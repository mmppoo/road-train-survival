// Former access to the tidal antenna: weathered ceramic shutters anchored
// into the tilted crust. Apertures have an inner shell and open through the
// shutters; their shadows and the staggered lip are geometry, not decals.
import {mix,random} from '../world-route.js';
const {max,cos,sin,PI}=Math;
const bone=[0xe2c5ac,0xb29b91,0x887b82,0xb7aaa0,0x59606c];
const inner=[0x3c4450,0x506073,0x6d7e86,0x6b5653];
export function scarpIntake(b,site,ctx,snap,rock,tube,shadows){
  if(site.at!==56317)return;
  const station=site.at-ctx.start,n=random(ctx.seed^3582533),low=ctx.low;
  const ground=(u,x)=>snap(u,x).y;
  const panels=[
    // Closely coupled shutters below the technical structures. The outward
    // end dives directly into a dark geological bed and is not freestanding.
    [-67,12.2,8.3,8.7,1.34,.5],[-51,16.7,12.7,14.9,1.9,.78],[-33,22.9,15.6,20.8,2.41,.65],
    [-17,18.3,12.4,22.2,2.73,.84]
  ];
  for(let j=0;j<panels.length;j++){
    const [du,x,w,h,thick,phase]=panels[j],u=station+du;
    const root=ctx.road(u).toArray(),foundation=snap(u,x).toArray();
    const shade=(a,b)=>.90+.06*cos(a*5.9+b*3.72+phase)+.02*sin(9*b+1.7*a);
    const pos=(a,t,r=0)=>{
      // Span points diagonally away from the road. The foot follows the
      // actual coarse terrain triangle, not floating on an analytic sample.
      const z=.48*w*a+.19*h*t*t+.34*cos(t*3.7+phase)*a;
      const wz=root[2]+z+(r-.07)*thick;
      const axle=u-z-(r-.07)*thick;
      const offset=x+w*(a-.357)+.37*h*t*t+.24*cos(a*3.4+phase)*t;
      const forward=ctx.road(axle);
      const y=foundation[1]+h*(t-.075)+.12*h*(a-.57)+.063*h*sin(PI*a*1.1)*t;
      return [forward.x+max(offset,6.7),y,wz];
    };
    const px=[0,.08,.145,.17,.23,.32,.46,.57,.61,.68,.781,.80,.87,.955,1];
    const py=[0,.064,.118,.168,.236,.277,.31,.38,.457,.50,.559,.637,.682,.74,.798,.866,.923,.974,1];
    for(let y=0;y<py.length-1;y++)for(let x=0;x<px.length-1;x++){
      const a=px[x],c=px[x+1],p=py[y],q=py[y+1];
      if(x>=5&&x<=8&&((y>=5&&y<=6)||(y>=9&&y<=10)||(j>0&&y>=13&&y<=14)))continue;
      const seal=(x===2||x===10||y===2||y===12||x===12&&y>5);
      const d=y%4===0&&j%2===0?1:(x+2*y+j)%3;
      b.quad(pos(a,p),pos(c,p),pos(c,q),pos(a,q),seal?bone[4]:bone[d],seal?.16:.31,shade(a,p));
      b.quad(pos(c,p,-1.2),pos(a,p,-1.2),pos(a,q,-1.2),pos(c,q,-1.2),inner[2],.15,.84);
    }
    for(const y of [5,9,13]){
      if(j===0&&y===13)break;
      const a=px[5],c=px[9],p=py[y],q=py[y+2],lip=.035;
      const corners=[[a,p],[c,p],[c,q],[a,q]];
      const rim=[[a-lip,p-lip*.52],[c+lip,p-lip*.52],[c+lip,q+lip*.52],[a-lip,q+lip*.52]];
      for(let k=0;k<4;k++){
        const [x0,y0]=corners[k],[x1,y1]=corners[(k+1)%4];
        const [X0,Y0]=rim[k],[X1,Y1]=rim[(k+1)%4];
        b.quad(pos(X0,Y0,.03),pos(X1,Y1,.03),pos(x1,y1,.21),pos(x0,y0,.21),bone[k===0?1:0],.49,.94);
        b.quad(pos(x0,y0,.21),pos(x1,y1,.21),pos(x1,y1,-1.2),pos(x0,y0,-1.2),inner[k],.12,.71);
      }
      const studs=low?4:8;
      for(let k=0;k<studs;k++){
        const v=mix(a,c,(k+.5)/studs),t=q+.019,rz=low?.09:.065;
        const path=[pos(v,t,.05),pos(v,t,.23),pos(v,t,.32)];
        tube(b,path,[rz,rz,rz*.52],[rz,rz,rz*.52],[.09,.09,.09],5,[inner[1],bone[0],inner[2]],n,.45);
      }
      // Deep baffles cover alternate apertures, leaving the others open to
      // sky and wall. Their floor angles disagree with the outer skin.
      if(y===9||j===2&&y===13){
        const depth=-.83;
        b.quad(pos(a,p+.018,depth),pos(c,p+.018,depth),pos(c,q-.019,depth-.19),pos(a,q-.019,depth-.19),inner[3],.14,.80);
      }
    }
    for(const x of [0,1])for(let i=0;i<py.length-1;i++){
      const l=py[i],r=py[i+1];
      b.quad(pos(x,l),pos(x,r),pos(x,r,-1.2),pos(x,l,-1.2),bone[i%3],.31,.90);
    }
    for(const z of [0,1])for(let i=0;i<px.length-1;i++){
      const l=px[i],r=px[i+1];
      b.quad(pos(l,z),pos(r,z),pos(r,z,-1.2),pos(l,z,-1.2),bone[i%3],.31,1.1);
    }
    for(const a of [.047,.28,.83,.965]){
      const outer=Array.from({length:low?7:14},(_,i)=>pos(a,i/(low?6:13),.21));
      tube(b,outer,outer.map((_,i)=>.27+.09*cos(i*.4+phase)),outer.map(()=>.17),outer.map((_,i)=>i*.09),low?5:7,
           [bone[0],bone[1],bone[4],bone[3]],n,.27);
    }
    // Stone-mortar haunches buttress each sill into the actual escarpment.
    for(const a of [.18,.79]){
      const Q=pos(a,.001,.35),U=-Q[2],pad=Q[0]-ctx.road(U).x;
      Q[1]=ground(U,pad)-.42;
      const load=pos(a,.43,-.53),a0=pos(a-.065,.13,.14),a1=pos(a+.09,.14,.14);
      const base1=[Q[0]-.45,Q[1],Q[2]+1.31],base2=[Q[0]+.81,Q[1],Q[2]+.72];
      b.quad(base1,base2,a1,a0,bone[2],.19,.85);
      b.face(a0,a1,load,bone[1],.1,.91);
      b.face(base1,a0,load,inner[1],.06,.73); b.face(base2,load,a1,inner[2],.08,.70);
      rock(b,Q,1.65,.84+1.17*n(),.63+1.1*n(),low?5:7,bone,n,{lean:1.04,tilt:.72,polish:.21,blade:true});
      shadows.push([U,pad,1.69,2.1,2.74,.54]);
    }
  }
}
