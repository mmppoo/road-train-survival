import {wind as r} from './waterside-kit.js';
const {sin,cos}=Math;
// Split-rib sedge and winding, ripening spikes of purple loosestrife.
// Woven as low three-dimensional fans, not a screen-facing alpha spray.
export function sedge(shape,T,spikes){
 const g=shape(T);
 for(let j=0;j<(spikes?5:8);j++){
  const a=2.399*j,v=sin(a),u=cos(a),R=.08+.11*r(j,2),h=.47+.4*r(j,81);
  const bend=.22+.17*r(j,14),W=.038+.041*r(j,100);
  let prev;
  for(let k=0;k<4;k++){
   const t=k/3,off=R+bend*t*t,X=u*off+.07*t,Z=v*off,Y=h*t-.29*t*t*t*r(j,34);
   const w=W*[.22,1,.83,.018][k],q=a+.85*t*t,p=sin(q)*w,b=cos(q)*w;
   const hue=j%3===2?0x98bc4b:j%3===1?0xe2db62:0xbfd14e;
   const shade=.17+.91*t;
   const n=g.vertex(X-p,Y,Z+b,0,t,hue,.91*shade);
   g.vertex(X+w*u*.42,Y+w*.19,Z+w*v*.42,.5,t,0xf4ef84,1.24*shade);
   g.vertex(X+p,Y,Z-b,1,t,hue,.67*shade);
   if(k){g.quad(prev,prev+1,n+1,n);g.quad(prev+1,prev+2,n+2,n+1);}
   prev=n;
  }
 }
 for(let j=0;j<(spikes?3:1);j++){
  const a=j*2.4+.56,x=.14*cos(a),z=.14*sin(a),H=.74+.18*r(j,36),off=.23*cos(a);
  const base=new T.Vector3(x,-.045,z),end=new T.Vector3(x+off,H,z+.08);
  const top=end.clone().add(new T.Vector3(off*.42,.25+.10*r(j,80),.04));
  // Slim taper from basal sheath through the fallen or blooming terminal.
  function ring(p,q,steps,color){
   for(let k=0;k<steps.length;k++){
    const [t,w]=steps[k],v=p.clone().lerp(q,t);let n;
    for(let d=0;d<4;d++){
     const A=d*2.0944+.45*k;
     n=g.vertex(v.x+w*cos(A),v.y,v.z+w*sin(A),d/3,t,color,.63+.67*t);
     if(d&&k)g.quad(n-5,n-4,n,n-1);
    }
   }
  }
  ring(base,end,[[0,.013],[1,.009]],0xc8c247);
  ring(end,top,[[0,.016],[.27,spikes?.048:.029],[.83,.025],[1,.004]],spikes?0xfa83bf:0xffcb64);
  if(spikes)for(let k=0;k<9;k++){
   const v=end.clone().lerp(top,k*.108+.03),A=k*2.4+j,u=cos(A),w=sin(A),d=.086-.0047*k;
   const c=[0xffbee4,0xdd5299,0xad6ebf,0xe27ddf][k%4];
   const m=g.vertex(v.x,v.y-.023,v.z,.5,0,c,.7);
   g.vertex(v.x+u*d-w*.039,v.y+.041,v.z+w*d+u*.039,0,.54,c,1.29);
   g.vertex(v.x+u*d,v.y+.08,v.z+w*d,.5,1,c,1.45);
   g.vertex(v.x+u*d+w*.039,v.y+.041,v.z+w*d-u*.039,1,.54,c,1.09);
   g.quad(m,m+1,m+2,m+3);
  }
 }
 return g.done();
}
