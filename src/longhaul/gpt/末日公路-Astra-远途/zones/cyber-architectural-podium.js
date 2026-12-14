// Transit-era podium architecture. Skin, exposed edges, recessed glazing,
// reveals, planted decks and stepped cores are independently fitted solids.
const {sin,cos,PI,abs,min,max,floor}=Math;
const ivory=0xa6ada1,stone=0x918775,metal=0x425959,steel=0x7b928e,frame=0x365352;
const ceramic=0x647975,glass=0x527f88,warm=0xf4c9a0,cold=0xa1dfea,shadow=0x293d3f;
const quarters=[
  [176,1,10.2,18.4,26.1,15,1],[231,-1,10.7,17.4,25.2,18,2],[309,1,11.9,20.3,31.4,23,0],
  [7350,-1,11.5,21.5,33,22,0],[18410,1,10.8,21,32,18,2],[29460,1,10.5,19,28.8,18,1],
  [41702,-1,11.2,18.6,29.2,16,0],
  [52863,1,8.9,19.4,30.1,25,0],[52894,-1,10.9,18.8,23.4,19,1],[52915,1,11.8,21,29.1,23,2],
  [52957,-1,12.7,17.4,25,31,0],[52967,1,12.1,21,32.1,35,1],[53029,1,10.4,17.8,28.1,20,0],
  [64227,1,11.7,22,31.3,24,1],[75589,-1,10.2,18,25.3,19,2],[87503,-1,10.9,19,25.3,19,0],
  [96207,-1,9.21,19.5,25.7,20,2],[96269,1,11.1,21,27.3,23,0],[96314,-1,11,19,29,26,1],
  [103633,1,10.6,19,27,19,0]
];
export function podiumPlot(s,side,margin=8){
 return quarters.some(([a,h,_,__,d])=>h===side&&abs(s-a)<d*.5+margin);
}
function skins(ctx){
 const {THREE:T,group,atlasShade}=ctx,forms=new Map(),color=new T.Color();
 function face(mode,A,B,C,D,col){
  const k=forms.get(mode)??{p:[],u:[],c:[]};
  const width=A.distanceTo(B),depth=B.distanceTo(C);
  const st=[[0,0],[width,0],[width,depth],[0,depth]];
  color.setHex(col);const vertex=[A,B,C,D];
  for(const j of D?[0,1,2,0,2,3]:[0,1,2]){
   const v=vertex[j];k.p.push(v.x,v.y,v.z);k.u.push(...st[j]);k.c.push(color.r,color.g,color.b);
  }
  forms.set(mode,k);
 }
 function finish(){
  for(const [mode,k] of forms){
   const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(k.p,3));
   geo.setAttribute('uv',new T.Float32BufferAttribute(k.u,2));geo.setAttribute('color',new T.Float32BufferAttribute(k.c,3));
   geo.setIndex(Array.from({length:k.p.length/3},(_,i)=>i));geo.computeVertexNormals();geo.computeBoundingSphere();
   const clear=mode==='clear concourse glazing',glaze=mode==='laminated glass'||clear,alu=mode==='anodised framing';
   const mat=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,transparent:clear,depthWrite:!clear,opacity:clear?.34:1,forceSinglePass:true,specular:glaze?0x889595:alu?0x586f75:0x333b3c,shininess:glaze?91:alu?49:13});
   mat.onBeforeCompile=q=>{
      q.vertexShader=q.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 cladP,refView;varying vec2 faceUV;')
      .replace('#include <begin_vertex>','#include <begin_vertex>\ncladP=position;faceUV=uv;refView=cameraPosition-(modelMatrix*vec4(position,1.)).xyz;');
      q.fragmentShader=q.fragmentShader.replace('#include <common>',`#include <common>
        varying vec3 cladP,refView;varying vec2 faceUV;
        float skinHash(vec2 p){vec3 k=fract(p.xyx*vec3(.1031,.1097,.1007));k+=dot(k,k.yzx+31.7);return fract((k.x+k.y)*k.z);}
        float skinNoise(vec2 p){vec2 k=floor(p),f=fract(p);f=f*f*(3.-2.*f);
         return mix(mix(skinHash(k),skinHash(k+vec2(1.,0.)),f.x),mix(skinHash(k+vec2(0.,1.)),skinHash(k+1.),f.x),f.y);}
      `).replace('#include <color_fragment>',`#include <color_fragment>
        vec2 surface=vec2(cladP.x+cladP.z,cladP.y);
        vec2 uv0=faceUV;
        float tiny=1.-smoothstep(.048,.281,length(fwidth(surface)));
        float seams=(1.-smoothstep(.009,.032,min(fract(surface.x*1.43),1.-fract(surface.x*1.43))))*tiny;
        float trace=skinNoise(surface*vec2(4.6,.492)),patina=.69+.3*skinNoise(surface*.412)+.08*skinNoise(surface*2.07);
        float grit=skinNoise(surface*vec2(47.,38.));
        vec3 nrm=normalize(cross(dFdx(refView),dFdy(refView))),D=normalize(refView);
        float grazing=pow(1.-abs(dot(D,nrm)),2.76);
        ${glaze?`diffuseColor.rgb*=.59+.39*patina; diffuseColor.rgb+=vec3(.103,.176,.192)*grazing;\n        diffuseColor.rgb*=.64+.36*smoothstep(.012,.063,mod(uv0.x,.485));`:alu?`diffuseColor.rgb*=.85+.21*patina-.13*trace+.08*(grit-.5)*tiny; diffuseColor.rgb+=vec3(.056,.074,.079)*grazing;`:`diffuseColor.rgb*=.74+.27*patina-.27*trace-.15*seams+.12*(grit-.5)*tiny; diffuseColor.rgb+=vec3(.031,.026,.019)*grazing;`}
      `).replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
        ${glaze?`vec2 inner=uv0+vec2(D.x*.224,D.y*.322);
          float fall=exp(-pow(abs(inner.y-.74)*1.12,2.));
          float vacancy=smoothstep(.41,.84,skinNoise(floor(surface*vec2(.69,.32))+5.27));
          float gauze=.34+.23*sin(inner.x*13.1)*skinNoise(surface*.58);
          float zoneLamp=vacancy*fall*gauze;
          totalEmissiveRadiance+=vec3(.028,.056,.066)*(.27+.61*grazing)*smoothstep(.018,.143,uv0.y);
          totalEmissiveRadiance+=vec3(.17,.108,.057)*zoneLamp;`:''}
      `);
   };
   mat.customProgramCacheKey=()=>`astra real podium ${mode}`;atlasShade?.(mat,.71);
   const mesh=new T.Mesh(geo,mat);mesh.name='cyberpunk / '+mode;group.add(mesh);
  }
 }
 return {face,finish};
}
function place(ctx,ground,u,side,x,d){
 const {THREE:T,road}=ctx,q=road(u);
 for(let dz=-d*.5-4;dz<d*.5+4;dz+=1.75)
   x=max(x,ctx.widthAt(u+dz)+2.85+side*(road(u+dz).x-q.x));
 let y0=q.y-.067,y=y0;
 for(const s of [-d*.485,0,d*.485]){
    const f=ground.snap(u+s,q.x+side*(x+.22)-road(u+s).x).y;
    if(side>=0)y=max(y,min(q.y+.18,f+.052));
 }
 const foot=(dx,z)=>ground.snap(u-z,q.x+side*(x+dx)-road(u-z).x).y-y;
 const p=(dx,y1,z)=>new T.Vector3(q.x+side*(x+dx),y+y1,q.z+(z??0));
 return {p,foot,y:y-y0};
}
function contour(p,y,W,D,R,x,z,n,tip=0){
 // Clockwise plan. Straight edges keep architectural bays at scale;
 // the arc length is not an enlarged bevel on a single rectangle.
 const list=[],c1=x+R,c2=x+W-R,a=D*.5;
 for(const [cx,cz,i0] of [[c2,z+a-R,0],[c1,z+a-R,1],[c1,z-a+R,2],[c2,z-a+R,3]]){
    for(let k=0;k<=n;k++){
      const t=(i0+k/n)*PI*.5,xx=cx+R*cos(t),zz=cz+R*sin(t);
      list.push(p(xx+tip*(zz-z)/D,y,zz));
    }
 }
 return list;
}
function lerp(A,B,t){return A.clone().lerp(B,t);}
function band(S,kind,A,B,tint){
 for(let i=0;i<A.length;i++){
  const j=(i+1)%A.length;S.face(kind,A[i],A[j],B[j],B[i],tint);
 }
}
function cap(S,mode,R,tint){
 const P=R[0].clone().add(R[R.length/2]).multiplyScalar(.5);
 for(let j=0;j<R.length;j++)S.face(mode,P,R[j],R[(j+1)%R.length],null,tint);
}
function handrail(b,A,B,height=.94){
 const {bar}=b,up=A.clone().sub(A);up.y=height;
 bar(A.clone().add(up),B.clone().add(up),.055,steel);
 const n=max(1,Math.ceil(A.distanceTo(B)/1.36));
 for(let j=0;j<=n;j++){
   const P=lerp(A,B,j/n);bar(P,P.clone().add(up),.045,steel);
 }
}
// Two alternative structural forms. The finned volumes are narrower
// than the cream arcades and have a forked backlit or masonry core.
function verticalUpper(ctx,b,S,p,W,D,roof,kind,n){
 const {unit,bar,pipe}=b,decks=kind===1?2:3;
 const glassTint=kind===1?0x58757e:0x5e6f72,metalTint=kind===1?0x839c98:0x8d8473;
 const limestone='folded limestone edges',fr='anodised framing',pane='laminated glass';
 const arr=kind===1?[[0,0,1.01,.92]]:
   [[-D*.235,0,.93,.46],[D*.274,3.09,.69,.31]];
 const begin=4.66;
 for(const [z,k,wa,da] of arr){
   const h=roof+k,wd=W*.73*wa,dp=D*.91*da;
   const rings=[begin,begin+(h-begin)*.16,begin+(h-begin)*.50,begin+(h-begin)*.76,h,h+1.2];
   const rr=(i,d=0,y=0)=>contour(p,rings[i]+y,
     wd*(i<3?1:.86-.08*(i-3))+d,dp*(i<3?1:.91-.09*(i-3))+d,Math.min(dp*.21,1.81)+d*.12,
     (.28+1.54*i*.51)+k*.23-d*.49,z+i*.27,Math.max(2,Math.round(n*.52)),(i-.7)*.39);
   for(let i=1;i<rings.length;i++){
     const R=rr(i),Q=rr(i-1),slab=rr(i-1,.41,-.18);
     cap(S,fr,slab,metalTint);band(S,limestone,rr(i-1,.53,-.27),slab,kind===1?0x818982:0x968e7d);
     for(let j=0;j<R.length;j++){
       const J=(j+1)%R.length,A=Q[j],B=Q[J],C=R[J],E=R[j];
       const span=A.distanceTo(B),num=Math.max(1,Math.ceil(span/1.93));
       for(let k=0;k<num;k++){
         const a=lerp(A,B,k/num),b1=lerp(A,B,(k+1)/num),c=lerp(E,C,(k+1)/num),d=lerp(E,C,k/num);
         S.face(pane,a,b1,c,d,(j+k+i)%5===0?0x657a73:glassTint);
         if((j+k)%3===0||num>1)bar(a,d,.061,metalTint,'wire');
         if(num>1&&(i+j+k)%7===1)bar(lerp(a,d,.27),lerp(b1,c,.27),.11,i%2?0xa59b80:0x9dc0be,'lens');
       }
     }
   }
   cap(S,fr,rr(rings.length-1),metalTint);
   const r0=rr(0),r1=rr(2),r2=rr(4),Nv=r0.length;
   // Fins run across several levels as one exposed carved blade, clear
   // of the glass. Paired angled faces bring their depth into the silhouette.
   for(let j=0;j<Nv;j+=2){
      const j0=j+(j%3===0?1:0),jn=(j+1)%Nv,N=(j+Nv/2)%Nv;
      const V0=r0[j0],V1=r1[j0],V2=r2[j0];
      function rebound(v,opp,f){const d=v.clone().sub(opp);d.y=0;return v.clone().addScaledVector(d.normalize(),f);}
      const z0=rebound(V0,r0[N],.58),z1=rebound(V1,r1[N],.86+(j%3)*.13),z2=rebound(V2,r2[N],.47);
      const R=r2[jn].clone();R.y+=.68;
      bar(z0,z1,.282,metalTint,'folded',.733);
      bar(z1,z2,.259,metalTint,'folded',.59);
      S.face(limestone,z0,z1,V1,V0,metalTint);S.face(limestone,z1,z2,V2,V1,metalTint);
      if(j%3===0)bar(z2,R,.137,steel,'folded',.22);
   }
   for(const dx of [-1,1]){
     const x=4.21+k*.23+wd*.35+dx*wd*.14,y=h+1.22;
     unit(p(x,y+.51,z+1.35),2.13,1.11,dp*.44,0x505e56,'folded');
     unit(p(x,y+1.14,z+1.35),2.29,.18,dp*.46,metalTint,'folded');
     pipe(p(x,y+.96,z+1.35+dp*.11),p(x,y+2.66+dx*.41,z+1.35+dp*.11),.218,metalTint);
   }
 }
 if(kind===2){
   // The slot between the two high courts is open to rain. Only the top
   // maintenance gallery and its bent tension rods span the gap.
   const span=D*.47,Y=roof*.68,X=W*.43;
   unit(p(X,Y,0),3.13,.295,span,0x707870,'folded');
   unit(p(X+1.57,Y+.84,0),.079,1.37,span-.29,0x758480,'foldedGlass');
   unit(p(X-1.59,Y+1.67,0),.165,.181,span+.11,0x8b8f84,'folded');
   for(let i=0;i<5;i++){
     const z=-span*.48+i*span*.24;
     bar(p(X-1.55,Y,z),p(X-1.55,Y+1.72,z),.093,steel,'folded');
     if(i!==4)bar(p(X-1.55,Y+1.73,z),p(X-1.55,Y,z+span*.24),.072,steel);
   }
 }
}
function civilTerrace(ctx,ground,b,u,len=7.5){
 const {road,THREE:T}=ctx,{unit,bar}=b;const initial=road(u),w=ctx.widthAt(u);
 for(const [a,c] of [[1.55,4.0],[4.0,6.72],[6.72,9.65],[9.65,12.83]]){
    const G=(d,x)=>ground.snap(u+d,x).y;
    const y=Math.max(...[-len*.5,0,len*.5].flatMap(z=>[G(z,w+a),G(z,w+c)]))+.061;
    const a0=road(u-len*.5,w+(a+c)*.5),a1=road(u+len*.5,w+(a+c)*.5);
    const P=a0.clone().lerp(a1,.5);P.y=y-.195;
    const yaw=-Math.atan2(a1.x-a0.x,-a1.z+a0.z);
    unit(P,c-a+.012,.379,a0.distanceTo(a1)+.085,0x677065,'tilework',[0,yaw,0]);
    const f=road(u,w+a);f.y=(y+Math.min(G(0,w+a),y-.46))*.5;
    unit(f,.191,Math.max(.46,y-G(0,w+a)+.18),len+.05,0x687270,'wetconcrete',[0,yaw,0]);
    if(a>4){
      const q=road(u,w+a+.28);q.y=y+.28;
      unit(q,.375,.53,len+.02,0x647666,'tilework',[0,yaw,0]);
      q.y+=.295;unit(q,.584,.107,len+.06,0x8c9181,'folded',[0,yaw,0]);
    }
 }
}
function fit(ctx,ground,b,haze,S,local,side,x,W,D,H,kind,id){
 const {unit,bar,pipe}=b,low=ctx.low,n=low?4:9;
 const {p,foot}=place(ctx,ground,local,side,x,D),roof=H,turn=kind===1?-.65:kind===2?.91:.45;
 const edge=(y,w=0,d=0,r=0,x=0,z=0)=>contour(p,y,W+w,D+d,3.09+r,x,z,n,turn*y/H);
 const DECK='folded limestone edges',AL='anodised framing',GL='laminated glass';
 const bc=kind===1?0x819698:kind===2?0x938778:0xa5a091;
 const bright=kind===2?0x9eaea5:0xb9b9a7,window=kind===2?0x4e6c73:kind===1?0x538c97:0x4b747d;
 const F=min(foot(.12,D*.45),foot(.12,-D*.46),foot(W-1.2,D*.46),foot(W,-D*.46))-.18;
 const below=edge(F,-.08,-.13,-.19,.075),base=edge(.16,.15,.32,.18,-.21);
 band(S,DECK,below,base,0x66726a);cap(S,DECK,base,bc);
 // Podium grades out in three continuous curved stone steps.
 for(let i=0;i<3;i++){
   const t=.105*i,A=edge(-.035+t,.07+i*.10,.064+i*.098,.24+i*.086,-.026-i*.079);
   const B=A.map(p=>p.clone().setY(p.y+.066));
   band(S,DECK,A,B,i===2?0x859386:0x747e74);cap(S,DECK,B,bright);
 }
 const inner0=edge(.21,-2.66,-2.71,-.37,1.21);
 const inner1=edge(4.433,-2.66,-2.71,-.37,1.21);
 const outer0=edge(.31,-.49,-.44,-.03,.151),outer1=edge(4.53,-.49,-.44,-.03,.151);
 for(let j=0;j<inner0.length;j++){
   const k=(j+1)%inner0.length,A=inner0[j],B=inner0[k],C=inner1[k],D0=inner1[j];
   const span=A.distanceTo(B);
   if(span<.029)continue;
   const panels=max(1,Math.round(span/3.41));
   for(let i=0;i<panels;i++){
     const l=i/panels,r=(i+1)/panels,front=lerp(outer0[j],outer0[k],l),top=lerp(outer1[j],outer1[k],l);
     bar(front,top,span>2?.233:.106,metal,span>2?'folded':'wire',span>2?.39:.16);
     const LL=lerp(A,B,l),RR=lerp(A,B,r),L2=lerp(D0,C,l),R2=lerp(D0,C,r);
     const open=(j>=n&&j<=n*2+2)||j===n*3+2;
     const tint=open?kind===0?0x94907c:0x807b70:0x5b777a;
     S.face(open?AL:GL,LL,RR,R2,L2,tint);
     if(!open||panels===1)continue;
     const n0=lerp(outer0[j],outer0[k],l+.075/panels),n1=lerp(outer0[j],outer0[k],r-.076/panels);
     const h0=lerp(outer1[j],outer1[k],l+.075/panels),h1=lerp(outer1[j],outer1[k],r-.076/panels);
     if(i%3!==0){
       // Inset glazing only on alternating bays. Next bay is open to
       // the adjacent circulation space; the occupant sees true parallax.
       const g0=lerp(n0,LL,.42),g1=lerp(n1,RR,.42),t0=lerp(h0,L2,.42),t1=lerp(h1,R2,.42);
       const m0=lerp(g0,t0,.21),m1=lerp(g1,t1,.21),m2=lerp(g1,t1,.88),m3=lerp(g0,t0,.88);
       S.face(kind===0?'clear concourse glazing':GL,m0,m1,m2,m3,window);
       bar(m0,m1,.095,steel,'folded');bar(m2,m3,.132,metal,'folded');
       bar(lerp(m0,m1,.49),lerp(m3,m2,.49),.067,steel,'wire');
       if(i%2===0){
        const c=lerp(LL,RR,.56);c.y+=1.02;
        unit(c,.83,1.86,.37,0xad8068,'folded');
        unit(c.clone().add(new ctx.THREE.Vector3(0,.46,0)),.78,.42,.414,0xa3b0a3,'foldedGlass');
       }
     }
     if(kind===0){
       const A0=lerp(n0,LL,.69),B0=lerp(n1,RR,.68);
       const a=lerp(A0,B0,.11),f=lerp(A0,B0,.78);
       a.y+=.71;f.y+=.71;
       bar(a,f,.231,i%2?0xa09379:0x65736c,'folded',.54);
       a.y-=.25;f.y-=.25;bar(a,f,.096,metal,'wire',.34);
       const r0=lerp(LL,L2,.27),r1=lerp(RR,R2,.27);
       bar(lerp(r0,r1,.14),lerp(r0,r1,.81),.481,0xa29883,'folded',.103);
       for(let k=0;k<8;k++){
         const l=lerp(LL,RR,.14+k*.092),h=lerp(L2,R2,.14+k*.092);l.y+=.28;h.y-=.905;
         bar(l,h,.062,k%3?0x817b68:0xa6a291,'wire',.093);
       }
       const q=lerp(A0,B0,.62),up=q.clone();q.y+=1.13;up.y+=2.377;
       bar(q,up,.214,0x5a716c,'folded',.41);
       q.y+=.53;unit(q,.19,.53,.32,0xa4b3a6,'foldedGlass');
     }
     const T0=lerp(L2,h0,.63),T1=lerp(R2,h1,.63);
     T0.y-=.377;T1.y-=.377;bar(lerp(T0,T1,.18),lerp(T0,T1,.84),.075,(i+j)%4===0?cold:warm,'lens');
     if(i%4===0){
       const lm=new ctx.THREE.Object3D();lm.name='cyber craft light / working bay';lm.position.copy(lerp(T0,T1,.5));lm.position.y-=kind===0?.56:.32;if(kind===0)lm.userData.concourse=true;ctx.group.add(lm);
     }
   }
 }
 // Setback soffits are authored as different rings, with real upper and
 // lower surfaces, rather than dark paint below a flat wall.
 if(kind!==0)verticalUpper(ctx,b,S,p,W,D,roof,kind,n);
 else {
 const levels=max(3,Math.floor((roof-4.7)/3.43)),step=(roof-4.7)/levels;
 for(let i=0;i<=levels;i++){
  const y=4.67+step*i,v=i/levels,w=-.84-2.02*v+(kind===1?1.28*sin(i*1.3):.24*sin(i*1.5)),d=-.32-4.72*v,z=1.1*sin(v*PI*.77);
  const bow=kind===1?2.27*v*v:1.78*v;
  const R0=edge(y-.31,w+.39,d+.48,.22,bow-.302,z);
  const R1=edge(y-.19,w+.93,d+.91,.12,bow-.52,z);
  const R2=edge(y+.105,w+.50,d+.52,.18,bow-.31,z);
  const R3=edge(y+.197,w-.32,d-.44,.06,bow-.014,z);
  band(S,DECK,R0,R1,0x838a80);band(S,AL,R1,R2,i%3===0?metal:0x647a75);band(S,DECK,R2,R3,bright);
  cap(S,DECK,R0,shadow);cap(S,DECK,R3,bc);
  if((i===0||i===2||i===levels)&&!low){
   for(let j=0;j<R2.length;j++){
    const k=(j+1)%R2.length;if(R2[j].distanceTo(R2[k])<.22)continue;
    const A=R2[j].clone().lerp(R3[j],.09),B=R2[k].clone().lerp(R3[k],.09);A.y-=.135;B.y-=.135;
    bar(A,B,.075,i===0?warmed(kind):0x9ca9a5,i===0?'lens':'clad');
   }
  }
  if(i===levels)break;
  const G0=edge(y+.328,w-1.91,d-1.88,-.57,bow+.55,z);
  const G1=edge(y+step-.281,w-1.3,d-1.45,-.44,bow+.73,z);
  const PI0=edge(y+.315,w-2.99,d-2.93,-.44,bow+1.11,z);
  const PI1=edge(y+step-.264,w-2.87,d-2.82,-.44,bow+1.21,z);
  for(let j=0;j<G0.length;j++){
   const next=(j+1)%G0.length,A=G0[j],B=G0[next],C=G1[next],DD=G1[j];
   const cols=max(1,Math.ceil(A.distanceTo(B)/2.27));
   for(let k=0;k<cols;k++){
    const t=k/cols,u=(k+1)/cols,a=lerp(A,B,t),bb=lerp(A,B,u),c=lerp(DD,C,u),d0=lerp(DD,C,t);
    const shore=lerp(PI0[j],PI0[next],t),high=lerp(PI1[j],PI1[next],t);
    const txt=(i+k+j)%5,brightB=txt===0&&j>n*.7&&j<n*3.4;
    S.face(txt===2&&i%2===1?AL:GL,a,bb,c,d0,brightB?0x859286:txt===2?0x63716a:window);
    if(cols>1||j%3===0){
     bar(a,d0,.071,metal,'wire',.11);
     S.face(AL,a,d0,high,shore,txt%4===1?bc:metal);
    }
    if(brightB&&cols>1){
     const a2=lerp(a,d0,.76),b2=lerp(bb,c,.76);
     bar(a2,b2,.075,warmed(kind),'lens');
    }
   }
  }
  // Exterior rail on the sheltered corner terraces allows actual access
  // to the retreating floors, visible above the head of the rider.
  if(i===1||i===3&&levels>5){
   for(let j=n+1;j<n*2+4;j++)handrail(b,R2[j],R2[j+1],.87);
   for(const f of [-1,1])unit(p(.92,y+.388,f*D*.21),.91,.52,2.72,0x546b5d,'folded');
  }
 }
 // Sculpted upper lift tower retreats twice then terminates in a split
 // penthouse with motor plant, solid plinths and independent rain caps.
 const hx=W*.693,m=roof*.383,groundRoof=roof-.3;
 const core=(y,r=0,w=0,d=0,sl=0)=>contour(p,y,W*.455+w,D*.54+d,2.33+r,hx-W*.22+sl,-D*.121,n*.56|0,(y-roof)*.15);
 const t0=core(groundRoof),t1=core(roof+m*.53,-.29,-1.77,-1.19,1.18),t2=core(roof+m,-.70,-2.25,-3.53,2.09);
 band(S,GL,t0,t1,window);band(S,GL,t1,t2,kind===0?glass:0x4e6665);
 for(let i=0;i<t2.length;i++){
   const j=(i+1)%t2.length;
   bar(t0[i],t1[i],.202,steel,'folded',.273);bar(t1[i],t2[i],.159,steel,'folded',.224);
   bar(t2[i],t2[j],.132,ivory,'folded',.201);
 }
 cap(S,AL,t2,darkTone(kind));
 unit(p(W*.76,roof+m+.72,-D*.126),4.06,1.38,3.03,0x415857,'folded');
 unit(p(W*.77,roof+m+1.46,-D*.126),4.31,.18,3.22,steel,'folded');
 for(let a=0;a<3;a++){
   const px=W*.74+.67*a,Y=roof+m+.23,z=-D*.126+D*.057*a;
   pipe(p(px,Y,z),p(px,Y+2.12+a*.63,z),.333,0x656f60);
   pipe(p(px,Y+2.02+a*.63,z),p(px,Y+2.16+a*.63,z),.438,0x86897b);
 }
 }
 // Open entrance landing on the approach-side return. Actual benches,
 // planter, glass mullions, guard rails, low-level cable and downspout.
 const FZ=D*.492,entry=W*.308;
 unit(p(entry,.09,FZ+1.03),7.32,.21,1.99,0x838275,'folded');
 unit(p(entry+.07,.48,FZ+.92),2.64,.36,.612,0x867559,'folded');
 for(const x of [entry-1.05,entry+1.18])unit(p(x,.25,FZ+.92),.214,.40,.62,metal,'folded');
 for(const x of [entry-2.52,entry+2.12])unit(p(x,.4,FZ+1.25),.73,.75,.80,0x5e7569,'folded');
 const gutter=p(.62,4.399,FZ-.68),down=p(.58,.361,FZ-.67);
 pipe(gutter,down,.119,steel);for(const y of [.81,2.729,3.711])pipe(p(.58,y,FZ-.67),p(.58,y+.087,FZ-.67),.178,ivory);
 for(let i=0;i<3;i++){
   const x=entry+2.23+i*.84,y=.39;
   unit(p(x,y,FZ-.48),.46,.69,.473,0x9c9273,'folded');
   unit(p(x,y+.344,FZ-.48),.481,.11,.489,0x535b57,'folded');
 }
}
const warmed=k=>k===2?cold:warm;
const darkTone=k=>k===1?0x516564:0x4f5550;
export function* architecturalPodiums(ctx,ground,b,haze){
 const {start,length}=ctx,S=skins(ctx);
 for(const at of [139.75,147.21,154.65,162.06]){
    if(at>=start&&at<start+length)civilTerrace(ctx,ground,b,at-start);
 }
 for(const [at,side,x,w,d,h,k] of quarters){
   if(at<start||at>=start+length)continue;
   fit(ctx,ground,b,haze,S,at-start,side,x,w,d,h,k,at);
   yield;
 }
 S.finish();
}

