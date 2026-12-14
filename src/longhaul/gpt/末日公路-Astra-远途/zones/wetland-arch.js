import {wind} from './waterside-kit.js';
// Retired railway crossing. Independent deck datum and computed scour depth,
// rolled through arch, curved outside stringer and a suspended timber walk.
// Every bent spans in x; the running coordinate z is actual road chainage.
export function birdCrossing({P,B,L,toe,low}){
 const Y=6.85,R=3.17;
 const oxide=0xc85a32,sun=0xf49956,shade=0x6e3f34,rail=0x2c3c43,band=0xffd688,stone=0xe4d1ad;
 const steel=(...args)=>L('iron',...args),pipe=(...args)=>L('pipe',...args),wood=(...args)=>L('timber',...args);
 // Tapered retaining piers with paired curved cutwaters, a tide band and
 // capstones stepped out above the supporting core.
 const bays=[-40,-25,17,39,55];
 for(let i=0;i<bays.length;i++){
  const z=bays[i],bottom=Math.min(toe(-R,z),toe(R,z),-3.9);
  const wide=(i===1||i===2)?1.15:.83;
  const pier=(h,y,w,d,c)=>{
   B('stone',0,y+h/2,z,2*R,h,d,c);
   for(const t of [-1,1]){
    B('ashlar',t*R,y+h/2,z,w,h,d,c);
   }
  };
  pier(Y-1.02-bottom,bottom,3.24*wide,2.63*wide,stone);
  pier(.32-bottom,bottom,3.69*wide,2.99*wide,0x788575);
  pier(.34,.32,3.38*wide,2.75*wide,0xb0a891);
  pier(.15,Y-1.72,3.45*wide,2.83*wide,0xb3a58a);
  pier(.41,Y-1.48,3.79*wide,3.11*wide,0xf9e4b7);
  for(const t of [-1,1]){
   const x=t*R;
   B('iron',x,Y-.94,z,1.31,.2,1.13,rail);
   B('pipe',x,Y-.735,z,.45,.98,.45,shade,[0,0,Math.PI/2]);
   for(const side of [-1,1])B('pipe',x+.51*side,Y-.735,z,.34,.09,.34,band,[0,0,Math.PI/2]);
  }
 }
 function bow(z0,z1,rise){
  const main=rise>10,N=main?24:12;
  const y=t=>Y+.38+rise*t*(1-t)*4;
  const x=(t,f)=>f*(R-.53*t*(1-t)*4);
  const z=t=>z0+(z1-z0)*t;
  for(let j=0;j<N;j++){
   const a=j/N,d=(j+1)/N,v=z(a),w=z(d),A=y(a),D=y(d);
   for(const side of [-1,1]){
    const X=x(a,side),V=x(d,side),thick=main?.67:.43;
    for(const h of [0,-thick]){
     steel(X,A+h,v,V,D+h,w,.52, h?shade:sun,.092);
    }
    steel(X,A-thick*.5,v,V,D-thick*.5,w,.31,oxide,thick);
    if(!(j%2)){
     B('iron',X,A-thick*.5,v,.61,thick+.11,.281,shade);
     if(main&&!low)for(const dh of [-.11,-.49])B('pipe',X-.327,A+dh,v,.111,.087,.111,band,[0,0,Math.PI/2]);
     if(j>0){
      // Hanger pair, threaded adjuster, connection shoe.
      for(const dz of [-.13,.13])pipe(X,A-.14,v+dz,side*R,Y+.37,v+dz,.067,rail);
      B('iron',R*side,Y+.24,v,.63,.85,.61,shade);
      B('pipe',R*side,Y+.93,v,.22,.67,.22,oxide);
      B('pipe',R*side,Y+1.28,v,.28,.096,.28,band);
     }
    }
   }
   if(A>Y+5.3&&D>Y+5.3){
    if(!(j%2))steel(x(a,-1),A-.29,v,x(a,1),A-.29,v,.32,oxide);
    const f=j%2?1:-1;
    steel(x(a,f),A-.22,v,x(d,-f),D-.22,w,.158,shade);
   }
  }
 }
 bow(-25,17,14.75);bow(17,39,7.11);
 for(let i=0;i<bays.length-1;i++){
  const a=bays[i],b=bays[i+1],N=Math.ceil((b-a)/2);
  for(let j=0;j<N;j++){
   const z=a+(b-a)*j/N,v=a+(b-a)*(j+1)/N;
   steel(-R,Y-.21,z,R,Y-.21,z,.357,shade);
   for(const side of [-1,1]){
    const x=R*side;
    steel(x,Y,z,x,Y,v,.49,oxide,.82);
    for(const dh of [-.39,.39])steel(x,Y+dh,z,x,Y+dh,v,.72,dh>0?sun:shade,.096);
    B('iron',x,Y,z,.637,.89,.165,shade);
    steel(.81*side,Y+.22,z,.81*side,Y+.22,v,.11,rail,.172);
    for(const dh of [.69,1.27])pipe(x,Y+dh,z,x,Y+dh,v,.052,dh>.75?band:rail);
    pipe(x,Y+.28,z,x,Y+1.27,z,.07,shade);
   }
   for(let k=0;k<3;k++)B('timber',0,Y+.017,z+(v-z)*k/3,5.89,.188,.271,0xc8a379);
   // Road-facing inspection walk on triangular brackets below the chord.
   const q=-R-1.82,h=Y-.79;
   steel(-R,Y-.92,z,q,Y-.92,z,.172,shade);
   steel(-R,Y+.37,z,q,Y-.92,z,.146,shade);
   for(let k=0;k<6;k++)wood(q+.123+k*.269,h,z,q+.123+k*.269,h,v,.241,0xd6b384,.116);
   pipe(q,h-.126,z,q,h+1.14,z,.063,rail);
   for(const d of [.56,1.13])pipe(q,h+d,z,q,h+d,v,.058,band);
  }
 }
}

// Bird survey platform. An opening between faceted vertical screens faces
// downriver. The shallow conical copper canopy is made of folded gores with
// radial standing seams; rafters and the second roof are visible from below.
export function surveyHide({P,B,L,toe,low,ctx}){
 const {THREE:T,group}=ctx;
 const N=12,pi=Math.PI,Y=3.31,H=7.25;
 const at=(k,r,y)=>[r*Math.cos(2*pi*k/N),y,r*Math.sin(2*pi*k/N)];
 const link=(A,D,w,color,kind='timber',dep=w)=>L(kind,...A,...D,w,color,dep);
 const rings=[[.035,10.55],[1.7,9.28],[3.27,8.23],[5.68,7.59],[5.72,7.38],[4.92,7.31]];
 const points=[],uv=[],idx=[],tint=[],v=new T.Color();
 const tan=0xe5c288,oak=0xffe4aa,rail=0x715039;
 for(let i=0;i<N;i++){
  const [x,,z]=at(i,3.86,0);
  L('pile',x,toe(x,z)-.78,z,x,8.01,z,.325,tan);
  B('pipe',x,Y-.46,z,.42,.29,.42,rail);
  B('pipe',x,H-.23,z,.42,.186,.42,rail);
  link(at(i,3.87,.2),at(i+1,3.87,Y-.437),.197,tan);
  link(at(i,3.87,Y-.32),at(i+1,3.87,Y-.32),.33,tan);
  link(at(i,3.89,H),at(i+1,3.89,H),.255,tan);
  link(at(i,4.99,7.34),at(i,0,10.21),.19,oak);
  link(at(i,3.86,6.55),at(i,4.99,7.34),.168,tan);
  if(i!==8&&i!==9){
   for(let k=0;k<14;k++){
    const y=Y+.16+k*.258;if(k>4&&k<10)continue;
    link(at(i,3.85,y),at(i+1,3.85,y),.245,k%3?tan:oak,'timber',.235);
   }
   for(const y of [Y+1.41,Y+2.63])link(at(i,3.92,y),at(i+1,3.92,y),.223,rail);
   for(const y of [Y+.63,Y+1.09])link(at(i,4.7,y),at(i+1,4.7,y),.088,tan,'pipe');
  }
  L('pile',...at(i,4.7,Y-.21),...at(i,4.7,Y+1.16),.14,tan);
  for(let j=0;j<rings.length;j++){
   const [r,y]=rings[j];
   if(j)link(at(i,...rings[j-1]),at(i,r,y),.086,0xc7ac76,'pipe');
   for(let k=0;k<=1;k++){
    const a=P(...at(i+k,r,y)),m=points.length/3;
    points.push(a.x,a.y,a.z);uv.push(k*r*.286,r*.61);
    v.setHex(j>3?0x4d4d3d:i%4===1?0x688c82:0x508779).multiplyScalar(.83+.46*wind(i,j));tint.push(v.r,v.g,v.b);
    if(j&&k)idx.push(m-3,m-2,m,m-3,m,m-1);
   }
  }
 }
 const g=new T.BufferGeometry();
 for(const [name,data,n] of [['position',points,3],['uv',uv,2],['color',tint,3]])g.setAttribute(name,new T.Float32BufferAttribute(data,n));
 g.setIndex(idx);g.computeVertexNormals();
 const mat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.68,metalness:.12,normalMap:ctx.atlasStock?.files['boulder-n']??null,normalScale:new T.Vector2(.21,.21)});
 ctx.atlasShade?.(mat);
 const mesh=new T.Mesh(g,mat);mesh.name='fen / copper umbrella';group.add(mesh);
 for(let j=-18;j<=18;j++){
  const x=.257*j;
  B('timber',x,Y,0,.246,.155,2*Math.sqrt(4.86**2-x*x),j%3?tan:oak);
 }
 L('pipe',0,10.2,0,0,12.2,0,.16,rail);
 for(const y of [10.6,10.85,11.09])B('pipe',0,y,0,.48,.128,.48,0xda9856);
 // Two rows of sockets, paired knee braces and a curved pile walk.
 const curve=t=>[-2.56-9.1*t+1.67*Math.sin(5.6*t),Y-.59*t,-3.79-17.66*t];
 for(let i=0;i<10;i++){
  const t=i/10,v=t+.1,[x,y,z]=curve(t),[X,D,Z]=curve(v);
  for(const a of [-1,1]){
   const f=1.03*a;
   L('pile',x+f,toe(x+f,z),z,x+f,y+1.08,z,.212,tan);
   L('timber',x+f,y-.26,z,X+f,D-.26,Z,.235,tan);
   L('timber',x+f,.33,z,X+f,D-.22,Z,.122,rail);
   for(const d of [.51,.99])L('pipe',x+f,y+d,z,X+f,D+d,Z,.067,oak);
  }
  for(let j=0;j<8;j++){
   const [a,b,c]=curve(t+.0125*j);
   B('timber',a,b,c,2.26,.11,.209,j%4?oak:tan);
  }
 }
}
