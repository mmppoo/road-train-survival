import * as THREE from '../../../../../../vendor/three/three.module.min.js';
import {sin,cos,PI,center,coast,span,random,air,noise,clock,origin} from './world.js';

// Batched, world-anchored shoreline details. All the profiles, boats, jetties
// and reefs share a single draw per coastal section, even in the mirror pass.
const shoreMaterial=new THREE.ShaderMaterial({
  side:THREE.DoubleSide,vertexColors:true,uniforms:{elapsed:clock,origin},
  vertexShader:`
    varying vec3 dye,wp;
    varying float mode;
    attribute float surfaceId;
    uniform float elapsed;
    void main(){
      mode=surfaceId; dye=color;
      wp=(modelMatrix*vec4(position,1.)).xyz;
      if(mode==4.)wp.y+=.105*sin(1.38*elapsed+position.z*.13+wp.x*.16);
      gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
    }`,
  fragmentShader:`${air} ${noise}
    varying vec3 dye,wp; varying float mode;
    uniform float elapsed,origin;
    void main(){
      float r=distance(cameraPosition,wp);
      if(smoothstep(1060.,1390.,r)>stipple())discard;
      vec3 n=normalize(cross(dFdx(wp),dFdy(wp)));
      vec2 stone=vec2(wp.x+.61*(wp.z-origin),wp.y);
      float strokes=noiseAt(stone*vec2(1.8,.53));
      float sun=clamp(.1+dot(n,normalize(vec3(.81,.74,-.43))),0.,1.);
      vec3 hue=dye;
      if(mode==1.){
        float bed=fract(wp.y*.46+strokes*.37+.053*stone.x);
        hue*=.69+.48*strokes+.12*smoothstep(.72,.9,bed);
        hue=mix(hue,vec3(.13,.159,.265),.72*(1.-smoothstep(.23,1.75,wp.y)));
      }
      vec3 col=hue*mix(vec3(.45,.49,.65),vec3(1.19,1.05,.87),sun)+vec3(.019,.027,.064);
      if(mode==2.){
        float f=grain(vec2(wp.x,wp.z-origin)*.72+elapsed*.43);
        if(f<.29)discard;
        col=mix(vec3(.14,.58,.72),vec3(.99,.99,.96),smoothstep(.32,.6,f));
      }
      if(mode==3.)col=hue;
      if(mode==4.)col=mix(col,hue,.48);
      gl_FragColor=vec4(atmosphere(col,r),1.);
    }`
});
const dark=[.126,.16,.223],ivory=[.99,.91,.734],oxide=[.87,.211,.091],stone=[.43,.41,.419];
export function harbour(index,low){
  const start=index*span,rand=random(index*134377+43121);
  const p=[],c=[],k=[],ids=[];
  function vertex(v,col,m){
    p.push(v[0],v[1],start-v[2]);c.push(...col);k.push(m);
  }
  function panel(a,b,d,e,col,m=0){
    const i=k.length;
    for(const v of [a,b,d,e])vertex(v,col,m);
    ids.push(i,i+1,i+2,i,i+2,i+3);
  }
  function spindle(x,d,profile,n,mode=0){
    for(let i=0;i<n;i++){
      const at=(a,j)=>[x+profile[j][1]*cos(a*2*PI/n),profile[j][0],d+profile[j][1]*sin(a*2*PI/n)];
      for(let j=1;j<profile.length;j++)
        panel(at(i,j-1),at(i+1,j-1),at(i+1,j),at(i,j),profile[j][2],mode);
    }
  }
  function reef(x,d,r,h,green,aspect=.73){
    const phi=rand()*6.28, N=r>13?24:10;
    const rim=[];
    for(let i=0;i<N;i++){
      const a=i/N*2*PI, cut=.78+.16*sin(a*3+phi)+.096*cos(a*5)+rand()*.13;
      const u=r*cos(a)*cut,v=r*sin(a)*cut*aspect;
      const at=(s,y,drift=0)=>[x+s*u+drift,y,d+s*v];
      const t=h*(.86+.096*cos(a*3+phi)+rand()*.091);
      rim.push([at(1.22,-1.6),at(1,1),at(.88,t*.43,r*.04),at(.71,t*.49),
        at(.68,t*.89,r*.09),at(.58,t,r*.08),at(.32,h),at(0,h),at(1.13,.175),at(1.22+rand()*.14,.139)]);
    }
    for(let i=0;i<N;i++){
      const a=rim[i],b=rim[(i+1)%N];
      for(let j=0;j<7;j++){
        const moss=[.315+rand()*.16,.435+rand()*.09,.15];
        panel(a[j],b[j],b[j+1],a[j+1],j>=5 && green?moss:stone,1);
      }
      panel(a[8],b[8],b[9],a[9],ivory,2);
    }
  }
  function cutArch(east,d,width,height){
    const around=low?13:23,steps=low?24:39,rings=[],r=random(7234827);
    const rust=[.438,.393,.305],blue=[.221,.258,.365],marrow=[.456,.441,.419],
      moss=[.295,.376,.167];
    const interpolate=(a,b,t)=>a.map((v,k)=>v+(b[k]-v)*t);
    for(let i=0;i<=steps;i++){
      const t=i/steps,phi=t*PI,c=cos(phi),sa=sin(phi);
      const toe=sa**1.64;
      const fault=(3.1*sin(6.3*phi+.17)+1.8*cos(14.9*phi)) * toe;
      const cx=east+width*c+6.2*sin(2.63*phi)+2.8*toe*sin(9*phi),
        cy=-2.7+height*(sa**.81)*(.93+.11*sin(2*phi+.42))+fault,
        cd=d-10.3*c+7.6*sin(2*phi)+3.3*toe*sin(7*phi);

      const inwardX=c,inwardY=sa;
      const radius=5.9+9.7*Math.abs(c)**3.4+2.2*cos(3*phi+.3)
         +.94*sin(12.8*phi)*toe+2.2*Math.max(0,-c);
      const ring=[];
      for(let j=0;j<around;j++){
        const a=j/around*2*PI;
        const seam=Math.max(0,sin(phi*17.2+cos(a*3)*.9));
        const chip=1+.147*sin(a*3+phi*2.8)+.119*cos(a*6-phi*1.2)
          +.074*sin(i*.82+j*13.1)+.056*r()-.112*seam**6;
        const radiusZ=radius*(.72+.24*cos(phi*.68))+2.8*Math.abs(c);
        const y=cy+inwardY*cos(a)*radius*chip;
        ring.push([cx+inwardX*cos(a)*radius*chip,y,cd+sin(a)*radiusZ*chip]);
      }
      rings.push(ring);
    }
    for(let i=0;i<steps;i++)for(let j=0;j<around;j++){
      const k=(j+1)%around,a=rings[i][j],b=rings[i][k],q=rings[i+1][k],v=rings[i+1][j];
      const level=(a[1]+b[1]+q[1]+v[1])*.25;
      const grain=.43+.25*sin(level*.72+i*.261)+.16*sin(j*3.14+i*.41)+.159*r();
      const strata=interpolate(j%8===1?rust:blue,marrow,grain);
      panel(a,b,q,v,(level>height*.84&&sin(j*.31+2*i)>.29)?moss:strata,1);
    }
    for(const side of [-1,1]){
      reef(east+side*(width+8.3),d-side*18,14.5,4.8,false,.81);
      reef(east+side*(width+18.8),d-side*29,6.7,1.85,false);
    }
  }
  function beacon(x,d,y){
    const profile=[[0,3.7],[1,3.7,stone],[1.5,3.25,ivory],[6.5,2.76,ivory],
      [10,2.48,oxide],[14,2.2,ivory],[17.3,2,oxide],[19.2,1.89,ivory],
      [19.9,2.96,stone],[20.36,2.96,dark],[20.48,1.61,ivory],[23.18,1.61,dark],
      [23.31,2.1,oxide],[24.91,.29,oxide],[25,.01,oxide]];
    const scale=index===1?1.46:1.12;
    spindle(x,d,profile.map(([h,r,v])=>[h*scale+y,r*scale,v]),18);
    for(let i=0;i<12;i++){
      const a=i*PI/6;
      const pt=(u,b,r)=>[x+cos(u)*r*scale,y+b*scale,d+sin(u)*r*scale];
      panel(pt(a,20.3,2.71),pt(a+.05,20.3,2.71),pt(a+.05,21.45,2.71),pt(a,21.45,2.71),dark);
      panel(pt(a,21.34,2.71),pt(a+PI/6,21.34,2.71),pt(a+PI/6,21.47,2.71),pt(a,21.47,2.71),dark);
      if(i%2===0)panel(pt(a,20.95,1.7),pt(a+.44,20.95,1.7),pt(a+.44,22.8,1.7),pt(a,22.8,1.7),[1,.82,.42],3);
    }
    for(let i=0;i<3;i++){
      const r=(3.27-i*.43)*scale,h=y+(3+i*5.5)*scale;
      panel([x-.39,h,d-r],[x+.39,h,d-r],[x+.39,h+1.31,d-r],[x-.39,h+1.31,d-r],dark);
    }
  }
  function cutter(x,d,s,a,canvas){
    const pt=(u,y,z)=>[x+s*(u*cos(a)-z*sin(a)),s*y,d+s*(z*cos(a)+u*sin(a))];
    for(const f of [-1,1]){
      panel(pt(-3,.07,0),pt(2.42,.07,0),pt(3.3,.76,0),pt(-3.2,.69,.81*f),f>0?oxide:ivory,4);
      panel(pt(-3.2,.69,.81*f),pt(3.3,.76,0),pt(1.3,.72,0),pt(-3.2,.7,0),dark,4);
    }
    panel(pt(-.09,.77,0),pt(.04,.77,0),pt(.04,8.3,0),pt(-.09,8.3,0),dark,4);
    for(const sign of [-1,1]){
      for(let i=0;i<5;i++){
        const at=(u,b)=>pt(sign*(.15+u*(sign<0?3.4:2.36))*(1-b),1.2+(sign<0?6.9:5.65)*b+.39*u*(1-b),.56*sin(u*PI)*(1-b));
        panel(at(i/5,0),at((i+1)/5,0),at((i+1)/5,1),at(i/5,1),sign>0?ivory:canvas,4);
      }
    }
    panel(pt(-2.9,.095,0),pt(3.5,.095,0),pt(2.7,.095,1.65),pt(-4.1,.095,1.45),[.042,.198,.359],3);
  }
  const focus=index===1?350:start+span*(.37+rand()*.23);
  const offshore=(d,b)=>Math.max(center(d)+88,coast(d))+b;
  const x=offshore(focus,54+rand()*44);
  if(index===1 || (index>4 && rand()<.17)){
    reef(x,focus,19,6.7,true);
    beacon(x,focus,6.65);
    for(let j=0;j<6;j++)reef(x+rand()*31-14,focus+16+j*4,3.8+rand()*5,1+rand()*4,false);
  }else if(rand()<.55){
    const scale=11+rand()*22;
    for(let j=0;j<4;j++)reef(x+rand()*32,focus+j*scale*.61,scale*(1-j*.164),scale*(.35+.7*rand()),true);
  }
  if(index===1 || rand()<.72)for(let j=0;j<5;j++){
    const d=start+22+rand()*147;
    cutter(offshore(d,115+rand()*125),d,.74+rand()*.96,rand()*2.7,j===2?[.936,.402,.167]:[1,.963,.849]);
  }
  // The sole natural sea gate is a continuous eroded rock volume,
  // with an actual opening and tidal feet. It does not restart per tile.
  const gate=72375;
  if(gate>=start&&gate<start+span){
    const east=Math.max(coast(gate-35),coast(gate),coast(gate+35))+48;
    cutArch(east,gate,33.7,31.6);
    reef(east+47,gate+39,14.9,13.4,false);
    reef(east-9,gate+51,12.6,6.4,true);
    reef(east+65,gate+61,9.8,16.1,false,.63);
  }
  // Regatta bay and the later vineyard port have individually seeded sail
  // groups moored along the actual shoreline, not a floating stand of props.
  for(const mark of [18600,84900]){
    const r=random(mark+66071);
    for(let j=0;j<(low?10:22);j++){
      const d=mark-46+j*8.04+(r()-.5)*16;
      const x=offshore(d,111+33*(j%5)+r()*41),sz=.57+r()*.63,angle=1.09+.26*r();
      if(d>=start&&d<start+span)cutter(x,d,sz,angle,j%6===0?[.956,.53,.246]:ivory);
    }
  }
  // Quays are oriented into the water and have individual pilings.
  for(let j=0;j<3;j++){
    const d=start+19+j*55+rand()*14,x=coast(d);
    if(x-center(d)<78 || rand()>.67)continue;
    const len=16+rand()*18;
    panel([x-6,1.5,d-1.7],[x+len,1.5,d-1.7],[x+len,1.5,d+1.7],[x-6,1.5,d+1.7],stone);
    panel([x-6,-.3,d-1.7],[x+len,-.3,d-1.7],[x+len,1.5,d-1.7],[x-6,1.5,d-1.7],dark);
    for(let t=1;t<len;t+=5)spindle(x+t,d-1.82,[[0,.32],[2.18,.32,dark]],5);
    cutter(x+len*.73,d+4,.78,0,ivory);
  }
  if(!p.length)reef(x,focus,6,3,false);
  const g=new THREE.BufferGeometry();
  for(const [name,data,n] of [['position',p,3],['color',c,3],['surfaceId',k,1]])
    g.setAttribute(name,new THREE.Float32BufferAttribute(data,n));
  g.setIndex(ids);
  return new THREE.Mesh(g,shoreMaterial);
}
