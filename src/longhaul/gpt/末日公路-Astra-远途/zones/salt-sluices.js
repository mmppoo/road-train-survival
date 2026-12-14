// Observed at road height, the closest lip turns into a field of fractured
// hexagonal slabs. A sill and inspection bridge beyond give a second scale;
// lower, widely spaced saline bar islands are deliberately behind the bridge.
// In particular y=0 is the brine, not the same height as the road crest.
import {wind,blendTint,markers,smooth} from './waterside-kit.js';
const {PI,sin,cos,min,max,abs}=Math;
const oxide=0x903e25, timber=0x695040, grey=0x718584, duck=0x345d66, cream=0xd9d9bd,
    copper=0xc48147, rust=0xac5931, dark=0x384546, rail=0xcead72;
const focal=[
 // station, side for salt crack, edge, two radii, lateral channel and bridge scale
 [72,-1,7.26,19,.96,1.03],[10064,1,7.65,25,1.02,.83],
 [20116,-1,7.94,18,1.04,.65],[32202,1,7.64,21,.91,.83],
 [44153,-1,8.09,21,1.19,.93],[57120,-1,7.41,22,1.12,1.01],
 [67193,-1,7.23,24,1.04,.83],[79137,1,8.16,19,.94,.78],
 [91027,1,7.18,24,1.12,.97],[103154,-1,7.94,26,.92,.71]
];
export function* saltSluices(ctx,b,skin){
 const {start,length,anchor,ground,road,low}=ctx,zero=-anchor.y;
 const {point,tri,join}=skin;
 const here=s=>s>=start&&s<start+length;
 const G=(s,x,h=0)=>ground(s-start,x,h);
 const L=(s,x,h)=>road(s-start,x,0).setY(zero+h);
 const frame=(s,side,x,h)=>{
  const a=L(s,side*x,h);
  const p=(xx,y,z)=>a.clone().set(a.x+side*xx,a.y+y,a.z-z);
  const B=(x,y,z,w,e,l,c,r)=>b.box(p(x,y,z),w,e,l,c,r);
  const A=(a,d,w,c,t)=>b.line(p(...a),p(...d),w,c,t);
  const pier=(x,y,z,w,c)=>{
   const pos=p(x,y,z),q=road(s+z-start),y0=G(s+z,pos.x-q.x,-.26).y;
   b.line(pos.clone().setY(min(pos.y-.10,y0)),pos,w,c);
  };
  return {p,B,A,pier};
 };
 // Common corners between adjacent cells are laid out once with a hash:
 // separation is then cut by shrinking each slab about its own centre. Rim,
 // undercut, damp halite and clay are all visible in grazing perspective.
 function lip(s,f,x,span,amp,seed){
  const density=low?1.35:.98, R=.78*density,B=R*1.7320508;
  const count=Math.floor(span/B),width=low?2:3;
  for(let j=-count;j<=count;j++){
   const fade=smooth(.0,.32,1-abs(j)/(count+.42));
   for(let c=0;c<width;c++){
    const k=(j+64)*333+c*57+seed;
    if(wind(k,1)<(c===0?.105:.18))continue;
    const dx=x+c*1.5*R+.36*sin(j*.65+seed)+.33*wind(k,13);
    const u=s+B*(j+.5*(c%2)),shelf=G(u,f*dx);
    const tilt=.41*wind(k,37)-.19;
    // Slabs sit on the raised levee. Foundation always extends below both
    // terrain and the waterline, including a break in the underlying bank.
    const heel=road(u-start,f*6.13);
    const base=min(heel.y-.12,max(shelf.y,zero+.08));
    const rising=fade*amp*(.15+.31*wind(k,201)+.37*(.5+.5*sin(j*.79+seed))+.27*c);
    const ledge=max(zero+.10,base+rising);
    if(ledge<zero+.13)continue;
    const center=shelf.clone().setY(ledge-.028+.042*wind(k,11));
    const dry=blendTint(0xc7c4bb,0xfff4d7,.25+.67*wind(k,57));
    const crest=point(center,dry,.95+.12*wind(k,4));
    const rings=[],corners=low?6:12;
    for(let i=0;i<corners;i++){
     // Break up straight wall returns; half-step corners are narrower,
     // with locally sheared laminae. They cast nonuniform fracture edges.
     const a=i*PI*2/corners+.20*(wind(k,175)-.5),snapx=c*1.5+cos(a),snapz=1.7320508*(j+.5*(c%2))+sin(a);
     const key=Math.round(snapx*2)*302+Math.round(snapz*4)+seed;
     const r=R*(.69+.33*wind(k,118)+.18*wind(i,k+9))*(i%2===1&&!low?.902:1);
     const rx=cos(a)*r+.21*(wind(key,1)-.5),rz=sin(a)*r+.18*(wind(key,3)-.5);
     const lateral=f*max(5.93,dx+rx),q=G(u+rz,lateral);
     const y=ledge+tilt*rx+.086*(wind(key,67)-.5)+.072*cos(a+.22*j);
     const foot=min(y-.39,q.y-.23,zero-.13);
     const lip=q.clone().setY(y);
     const p=(factor,h)=>lip.clone().lerp(center,1-factor).setY(h);
     const pale=blendTint(0xe6ddc1,0xf7f3e8,wind(k,i+9));
     const band=low?[[.85,y-.035,dry],[1,y,pale],[.97,y-.103,0xceac90],[.93,foot,0x71564b]]:
       [[.76,y-.048,dry],[.89,y+.023,pale],[1.,y,pale],[.97,y-.087,0xe3cca8],
         [.89,y-.123,0x96725b],[.91,y-.157,0xc4ab8d],
         [.86+.14*wind(k,i),y-.22,0xf2e4cd],[1.06+.036*wind(i,k),y-.28-.04*wind(k,i+3),0xd6c2a2],
         [1.14,foot,0x725747]];
     rings.push(band.map(([r,h,c],t)=>point(p(r,h),c,.88+.13*wind(key,t+4))));
    }
    for(let k=0;k<corners;k++){
     const a=rings[k],d=rings[(k+1)%corners];
     tri(crest,a[0],d[0]);
     for(let t=1;t<a.length;t++)join(a[t-1],a[t],d[t],d[t-1]);
    }
   }
  }
 }
 for(const [s,f,x,span,amp] of focal)if(here(s)){lip(s,f,x,span,amp,s);yield;}
 // Small crystal clusters in additional salt fields. The ordinary kilometres
 // between the workings stay open, with long unbroken strands of blue water.
 markers(start,length,1237,391,264,360,(u,k,s)=>{
  if(s<340||s>107480||focal.some(([i])=>abs(i-s)<185)||wind(k,347)<.286)return;
  const f=wind(k,98)<.5?-1:1;
  if(G(s,8*f).y>zero-.29)lip(s,f,7.73,7.38,.64,s);
 });
 yield;
 function tower(s,f,x,q,direction,shape){
  const bed=G(s,x*f),roadY=road(s-start).y,datum=max(roadY+.25,zero+2.07,bed.y+.39);
  const {p,B,A,pier}=frame(s,f,x,datum-zero);
  const H=4.41*q,W=1.76*q,Z=1.41*q;
  const color=shape===1?oxide:duck;
  // Seated sill, diagonal struts and double-gate opening.
  for(const sw of [-1,1])for(const sz of [-1,1]){
    const tx=sw*W,tz=sz*Z;
    pier(tx,.19,tz,.57,0x988775);
    B(tx,.11,tz,.77,.28,.76,0xb5ad91);
    B(tx,.337,tz,.53,.158,.58,0x785643);
    B(tx,H*.47+.33,tz,.275,H*.94,.31,color);
    if(sw===-1)A([tx,.4,tz],[tx,H*.56,-tz],.15,timber);
    A([tx,H-.55,tz],[sw*.61,H+.51,sz*Z],.22,grey);
    A([tx,H-.67,tz],[sw*W,H+.56,sz*.46],.154,copper);
    if(!low)for(const y of [.45,H*.42,H*.77,H+.1])B(tx,y,tz,.32,.11,.35,0xac9c7e);
  }
  B(0,H+.38,0,2*W+.77,.23,2*Z+.74,duck);
  B(0,H+.60,0,2*W+.54,.15,2*Z+.47,cream);
  for(const k of [-1,1]){
    B(k*W,.67,0,.42,.34,2*Z+.21,duck);
    B(k*W,H-.16,0,.32,.34,2*Z+.13,timber);
    for(let i=0;i<4;i++)B(k*W,H+1.27,Z*(i/1.5-1),.077,1.13,.087,copper);
    A([k*W,H+1.84,-Z],[k*W,H+1.84,Z],.077,rail);
    A([k*W,H+1.33,-Z],[k*W,H+1.33,Z],.071,timber);
  }
  // Capstan drive, exposed ring wheel and two coarse lift screws. No flat
  // printed wheel; the guide rods disappear below the gate in the brine.
  const wheelH=H*.62;const n=low?12:22;
  const ring=a=>[W*.04+.77*cos(a),wheelH+.77*sin(a),-Z-.38];
  for(let i=0;i<n;i++){
    const a=i*2*PI/n,d=(i+1)*2*PI/n;
    A(ring(a),ring(d),.105,oxide,'rod');
    if(i%(low?3:4)===0)A([W*.04,wheelH,-Z-.38],ring(a),.077,copper);
  }
  A([W*.04,wheelH,-Z-.63],[W*.04,wheelH,-Z+.36],.339,grey,'rod');
  for(const col of [-1,1]){
   const x0=col*W*.49;
   A([x0,-.77,-Z+.10],[x0,H+1.09,-Z+.10],.121,cream,'rod');
   B(x0,H+.89,-Z+.10,.38,.42,.36,color);
   B(x0,H*.57,-Z+.09,.51,.19,.42,timber);
  }
  for(let j=0;j<6;j++)B(0,.18*j-.42,-Z+.22,2*W-.5,.168,.136,j%2?timber:grey);
  const outer=shape===2?18.7:21.3, step=outer/5;
  // Across the channel only. Observe the empty sky through each gusset bay.
  const rise=(i)=>.54*q*sin(PI*i/5)+direction*.12*i;
  for(let j=0;j<=5;j++){
    const tx=W+j*step,ty=1.81+rise(j);
    for(const k of [-1,1]){
      const z=k*.57;
      if(j>0){
       pier(tx,ty-.06,z,.251,grey);
       A([tx,ty-.02,z],[tx-.86,ty-1.1,z],.141,timber);
       A([tx,ty-.02,z],[tx+.48,ty-.69,z],.109,timber);
      }
      if(!j)continue;
      const x0=tx-step,h0=1.81+rise(j-1);
      A([x0,h0,z],[tx,ty,z],.185,color);
      A([x0,h0+1.22,z],[tx,ty+1.22,z],.122,rail);
      A([tx,ty,z],[tx,ty+1.28,z],.10,timber);
      A([x0,h0,z],[tx,ty+1.22,z],.086,oxide);
      if(!low)A([x0,h0+1.22,z],[tx,ty,z],.074,grey);
      if(k===1){
       A([x0,h0+.43,0],[tx,ty+.43,0],.57,duck,'rod');
       A([tx-.20,ty+.43,0],[tx+.13,ty+.43,0],.745,copper,'rod');
      }
    }
  }
  A([W+outer,2.24+rise(5),0],[W+outer,-1.9,0],.55,duck,'rod');
  // Timber rescue landing running down to the gate, separate boards.
  for(let i=0;i<6;i++){
   const z=-Z-1.01-.49*i,x0=.19,hi=.12-.085*i;
   B(x0,hi,z,2*W+.05,.148,.469,i%2?0x97725a:0x836855);
   if(i===5||i===0)for(const sg of [-1,1])pier(x0+sg*(W-.14),hi,z,.21,grey);
  }
 }
 for(const v of [[94,-1,9.88,1.10,.36,1],[10096,1,12.2,.79,.4,0],[20199,1,12.8,1.05,.15,2],
   [44308,-1,13.7,.86,.32,2],[57150,-1,10.18,1.14,.45,0],[67249,1,14.83,.82,-.32,1],
   [79297,1,12.46,1.12,.3,0],[91081,-1,12.38,.95,-.63,2],[103271,-1,12.49,.79,.28,0]]){
   if(here(v[0])){tower(...v);yield;}
 }
 // Low terraces break and thin shoreward, not raised mountain walls.
 // Their face runs oblique to the camera to expose the second return.
 for(const [s,f,at] of [[268,-1,37],[10411,1,51],[20527,-1,58],[32411,1,42],[44802,-1,58],
  [57395,-1,36],[67899,1,60],[79707,1,49],[91221,-1,41],[103330,1,66]]){
  if(!here(s))continue;
  let old;
  for(let i=0;i<=25;i++){
    const t=i/25,rise=sin(PI*t)**.66*(.8+.19*cos(i*.7+s)),u=s+115*(t-.5);
    const r=at+22*t+2.9*sin(s+i*.41),rr=G(u,r*f).y-zero;
    const c=max(.28,rr-.9);
    const row=[];
    for(const [x,h,co] of [[-3,-2,0x938475],[0,.56,0xbbac95],[1,.77,0xf7eedf],
      [2,1,0xdacca5],[7,.93,0xbbb2a6],[9,1.54,0xc2b49f],[14,1.59,0xf6ede6],[16,1.22,0xb3ad9e],
      [26,.61,0xa3a5a1],[37,-2,0xa5a9a3]]){
      const v=L(u+(x*.37),f*(r+x),h<0?h:c+h*rise*3.87+.11*sin(i*1.02+x));
      row.push(point(v,co,.73+.17*wind(i,x)));
    }
    if(old)for(let j=1;j<row.length;j++)join(old[j-1],row[j-1],row[j],old[j]);old=row;
  }
  yield;
 }
}
