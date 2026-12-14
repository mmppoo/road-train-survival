// Salinas. The route sits on a causeway: sea level, not road height, is the
// datum for the limestone escarpments, raceways and the conveyor galleries.
import {wind,markers,blendTint,smooth} from './waterside-kit.js';
const {PI,sin,cos,abs,floor,max,min}=Math;
const teal=0x315761,oxide=0x99482c,blue=0x407780,tin=0x909791,bronze=0xcd8745,
      soot=0x353937,chalk=0xe6dbc6,glass=0x253c42,cork=0x95735c,beam=0x5a514a;
const headworks=[
  // s, side, lateral offset, depth half-span, rise, horizonward extent, seed
  [109,-1,19,27,5.28,23,5],[160,-1,30,49,10.46,37,9],[226,-1,46,71,6.25,43,7],
  [10069,-1,23,43,9,32,1],[10162,-1,42,61,6,49,5],
  [20209,1,30,56,12,38,11],[26594,1,53,33,11,34,6],
  [32297,1,25,42,8,30,21],[44183,-1,33,48,15,42,17],
  [57141,-1,22,24,2.68,15,11],[57213,-1,45,46,6.8,32,18],[57287,-1,32,40,3.3,27,46],
  [67213,-1,14,39,10.65,31,27],[67293,-1,23,52,19.3,48,31],
  [79228,1,31,50,12.3,43,9],[91049,1,17,30,6.6,21,11],
  [91094,1,21,46,13.7,32,2],[91166,1,31,67,20.9,49,12],[91266,1,32,51,11.07,26,8],
  [103206,-1,31,51,10.6,37,36]
];
// Cut a low winding channel, with a brine bar on the opposite side. Keep
// several open kilometres of seamless mirror between the old workings.
export function saltChannel(s,x,bed){
 const r=abs(x),f=x<0?-1:1;
 if(r<6.1||r>143||s<13||s>107750)return bed;
 const lane=sin(s*.0029+f*1.91)+.36*cos(s*.0114-f)+.24*sin(s*.039+f*3.71);
 const wet=smooth(-.79,.32,lane);
 const near=8.02+.59*sin(s*.164+f)+.86*cos(s*.073+f)+.32*cos(s*.509);
 const far=26+6*sin(s*.042+f)+5.7*cos(s*.013-f*2.45)+1.22*sin(s*.177);
 const under=smooth(near-2,near+2.4,r)*(1-smooth(far-3.7,far+2.9,r));
 const pool=smooth(38,67,r)*(1-smooth(92,143,r))*(.775+.224*sin(s*.007+x*.014));
 const tip=(a,w)=>1-smooth(w,w+96,abs(s-a));
 const open=max(tip(161,160),tip(57160,117),tip(91084,136),tip(67247,95));
 const rail=f>0?max(tip(57187,73),tip(103231,78)):tip(79207,80);
 const bypass=(1-rail*smooth(9,14,r))*(1-tip(26554,85))*(1-smooth(107160,107750,s))*smooth(13,53,s);
 const cut=max(under*max(wet,open),pool*(.68+.32*wet));
 return bed+min(0,-1.85+.22*lane-bed)*bypass*cut;
}
export function* saltCutworks(ctx,b,skin){
 const {start,length,road,low,anchor,ground}=ctx,zero=-anchor.y;
 const {point,join,tri}=skin;
 yield* reefs(ctx,b,skin);
 const here=s=>s>=start&&s<start+length;
 const at=(s,x,y)=>road(s-start,x).setY(zero+y);
 // A cutting is laid up as faulted, laterally shifting strata, with lips on
 // the dissolution bands, undercut tide notches and independent collapse fans.
 function scarp(s,f,x,len,h,span,k,poster){
   const n=poster?(low?34:73):(low?17:31),steps=poster?(h<4?2:h<10?3:4):3;
   const white=s>56900&&s<57500?1:(s<650?.7:.24);
   const breaks=[0];
   for(let j=1;j<steps;j++)breaks.push((j+.62*(wind(k*3,j)-.5))/steps);
   breaks.push(1);
   const columns=[];
   for(let j=0;j<=n;j++){
     const a=(j+.44*(wind(k,j)-.5))/n*2-1;
     const rise=smooth(.011,.51,1-abs(a))*(.82+.122*sin(a*6+k)+.09*cos(11*a-k)+.05*sin(a*29+k)+.053*wind(j,k));
     const fault=1.22*sin(5*a+k)+.78*sin(a*11-k)+.49*cos(a*23)+.39*sin(a*49+k);
     const toe=x+span*(.37*a*a+.067*abs(a)+.067*fault+.024*wind(j,k));
     const u=s+len*a;
     columns.push({a,rise,dist:max(9.5,toe),u,fault});
   }
   let prev;
   function ridge(row){if(prev)for(let i=1;i<row.length;i++)join(prev[i-1],prev[i],row[i],row[i-1]);prev=row}
   const strip=poster?[[0,0,0x795645],[.18,.16,0xbb8560],[.38,.26,0xca9c7f],[.46,.36,0x805647],[.6,.3,0x976c56],[.91,.24,0xe0c19a],[1,.34,0xf7ecd1],[1,.94,0xd9bf9b]]:
     [[0,0,0x805a46],[.23,.23,0xc99367],[.51,.47,0x88604e],[.85,.35,0xdab086],[1,.33,0xf2e2c7],[1,.94,0xc6ad99]];
   for(let m=0;m<steps;m++){
     const skill=.51+.62*wind(k,m+140);
     for(const [rs,re,c] of strip){
       const row=[];
       for(const [j,{a,rise,dist,u,fault}] of columns.entries()){
         const ripple=.54*sin(10*a+m*2+k)+.43*cos(18*a-3*m)+.36*sin(28*a+m);
         const slot=.72*floor(sin(6*a+k)*1.21+.21)+.32*floor(3*cos(3*a+k));
         const t=breaks[m]+rs*(breaks[m+1]-breaks[m]),stain=wind(j,m+k);
         const split=floor(8*wind(floor(j/4),k+m))*.013;
         const y=-.24+h*rise*(t+.054*ripple+.036*slot+.081*(stain-.5)-split*(1-t));
         const lateral=dist+span*(.51*(m+re*skill)/steps+.064*ripple+.034*slot+.075*stain+.4*split);
         const reach=u+(.89*sin(k+a*6+rs*.34+m)+.66*fault)*t*.94;
         const shade=.69+.24*stain+.08*slot+.091*sin(a*28);
         row.push(point(at(reach,f*max(8.48,lateral),!rs&&!m?-2.9:y),
           blendTint(c,0xfbfaf3,(.15+.11*t+.55*white)*(.57+.43*rs)+.17*stain),max(.46,shade)));
       }
       ridge(row);
     }
   }
   for(const [inset,lift] of [[.71,.96],[.92,.72],[1.07,.51],[1.14,-.41]]){
     ridge(columns.map(({u,a,rise,dist,fault})=>point(at(u,f*(dist+span*inset),
       lift<0?-3:-.38+h*rise*(lift+.06*sin(k+8*a)+.034*fault)),lift>.8?0xfff0d9:0xb79372)));
   }
   for(let i=0;i<n*(poster?3:1);i++){
     const j=floor(wind(i,k+55)*n),{dist,u,rise}=columns[j];
     const r=(.18+wind(i,k+1)**2*min(1.66,h*.27))*(.34+.95*rise);
     const d=max(8.84+r*1.2,dist+1.57-4.3*wind(i,k+70)),v=u+3.65*(wind(i,16)-.5);
     const p=ground(v-start,f*d);
     p.y=max(p.y,zero-.19)+r*.19;
     b.poly(p,r*1.59,r*.76,r*1.81,blendTint(0x976b51,0xf5e7d6,wind(j,i+17)+white*.63),[.5*wind(i,2),2.83*wind(i,6),-.56*f]);
   }
 }
 for(const c of headworks)if(here(c[0])){scarp(...c,true);yield}
 markers(start,length,512,247,177,981,(u,k,s)=>{
   if(s<610||s>107510||headworks.some(q=>abs(q[0]-s)<184))return;
   const f=wind(k,21)<.5?1:-1,d=wind(k,11),h=wind(k,62),active=sin(s*.0021)>.29;
   scarp(s,f,active?21+17*d:48+17*d,22+43*wind(k,1),active?6.5+9*h:4+7*h,23+23*d,k,false);
   if(h>.73)scarp(s+61,f,53+14*d,49,11+5.6*h,42,32+k,false);
 });
 yield;
 // Rigid local frame with a uniform scale. The hopper and glazed head house
 // are open below their floors so the far water is visible through the truss.
 function works(s,f,x,scale,count,hero){
   const o=at(s,x*f,0);
   const p=(r,y,z)=>o.clone().set(o.x+f*scale*r,zero+y*scale,o.z-z*scale);
   const B=(r,y,z,w,h,d,c)=>b.box(p(r,y,z),w*scale,h*scale,d*scale,c);
   const L=(a,d,t,c,kind='box')=>b.line(p(...a),p(...d),t*scale,c,kind);
   const n=hero?(low?15:26):10;
   const hi=hero&&!low;
   function cylinder(x,z,profile){
     let last;
     for(const [r,y,c] of profile){
       const row=[];
       for(let j=0;j<n;j++){
         const a=j*2*PI/n;
         row.push(point(p(x+r*cos(a),y,z+r*sin(a)),c,.89+.127*wind(j,s)));
       }
       if(last)for(let j=0;j<n;j++){const l=(j+1)%n;join(last[j],last[l],row[l],row[j])}
       last=row;
     }
     const lid=point(p(x,profile.at(-1)[1],z),tin);
     for(let j=0;j<n;j++)tri(last[j],last[(j+1)%n],lid);
   }
   function rail(a,d,bays){
     const A=p(...a),D=p(...d);
     for(let i=0;i<=bays;i++){
       const q=A.clone().lerp(D,i/bays);
       b.line(q,q.clone().setY(q.y+scale*1.07),.105*scale,bronze);
     }
     for(const rise of hi?[.53,1.07]:[1.07])b.line(A.clone().setY(A.y+scale*rise),D.clone().setY(D.y+scale*rise),.094*scale,bronze);
   }
   function bridge(a,d,bays){
     const q=(t,y,z)=>[a[0]+t*(d[0]-a[0]),a[1]+t*(d[1]-a[1])+y,a[2]+t*(d[2]-a[2])+z];
     L(a,d,1.43,teal);
     for(const k of [-1,1]){
       L(q(0,.82,k),q(1,.82,k),.28,tin);
       L(q(0,-.96,k),q(1,-.96,k),.26,oxide);
       for(let j=0;j<bays;j++)L(q(j/bays,j%2?.83:-.92,k),q((j+1)/bays,j%2?-.92:.83,k),.187,bronze);
       if(hero)rail(q(0,.83,k),q(1,.83,k),bays);
     }
   }
   for(let i=0;i<count;i++){
     const r=9.2+i*7.74,y=17+i*.22;
     const hue=i%2?0xdbc9ab:0xd3c4ac;
     cylinder(r,0,[[.61,2.36,soot],[.78,3.36,oxide],[3.31,6.49,teal],[3.54,6.72,soot],[3.54,7.32,tin],
       [3.54,y-3.64,hue],[3.54,y-3.51,hue],[3.59,y-3.48,oxide],[3.59,y-2,oxide],[3.54,y-1.95,chalk],[3.54,y,chalk],
       [3.68,y+.03,teal],[3.68,y+.25,teal],[.96,y+1.57,tin],[.96,y+2.03,teal]]);
     for(const k of [-1,1])for(const z of [-1,1]){
       B(r+k*2.34,1.46,z*2.35,.48,10.9,.48,teal);
       L([r+k*2.32,1.3,z*2.35],[r-k*2.32,6.54,z*2.35],.19,oxide);
       B(r+k*2.34,-.66,z*2.35,1.1,5.19,1.09,cork);
     }
     if(hero){
       for(let j=0;j<(hi?15:8);j++){
         const a=PI+.11+(PI-.22)*j/(hi?14:7);
         B(r+3.54*cos(a),(y+6.6)*.5,3.54*sin(a),.075,y-6.6,.08,j%5?tin:beam);
       }
       for(const xo of [-.34,.34])B(r+xo,13,-3.67,.095,13,.115,teal);
       if(hi)for(let j=0;j<29;j++)B(r,.447*j+6.79,-3.7,.73,.059,.09,tin);
     }
     L([r,y+1.46,0],[r,21.04,0],.77,teal,'rod');
   }
   const end=9.2+(count-1)*7.74;
   bridge([.3,21.17,0],[end+1.79,21.17,0],count*4+2);
   for(const a of [-1,1])for(const d of [-1,1]){
     B(a*3.35,6,d*3.19,.57,20,.62,blue);
     B(a*3.35,-1.2,d*3.19,1.68,6.81,1.62,cork);
     for(let j=0;j<3;j++){
       const base=1.72+j*4.41;
       L([a*3.35,base,d*3.19],[-a*3.35,base+4.4,d*3.19],.22,oxide);
       L([a*3.35,base,d*3.19],[a*3.35,base+4.4,-d*3.19],.2,teal);
       if(a>0)B(0,base,d*3.19,7.07,.34,.33,teal);
       if(d>0)B(a*3.35,base,0,.33,.33,6.93,blue);
     }
   }
   B(.03,10,.03,2.72,19,2.32,oxide);
   B(0,15.05,0,9.77,.68,9.01,teal);
   B(0,18.61,0,7.34,6.36,6.99,oxide);
   B(0,21.3,0,7.48,2.41,7.16,glass);
   B(0,23.54,0,7.52,2.09,7.12,0xc8b699);
   B(0,24.61,0,8.34,.5,7.86,teal);
   B(-1.11,25.88,.28,3.64,2.2,3.74,teal);
   B(-1.11,27.11,.28,4.11,.25,4.27,tin);
   B(-1.29,29.02,.03,.17,4.48,.17,oxide);
   B(-1.29,31.14,.03,.39,.48,.37,bronze);
   for(let j=-4;j<=4;j++){
     B(.91*j,21.35,-3.64,.154,2.62,.18,tin);
     B(-3.83,21.35,.86*j,.174,2.62,.156,tin);
   }
   if(hero){
     for(let j=-9;j<=9;j++){
       B(.39*j,17.71,-3.56,.105,4.57,.13,j%3?0xae6243:beam);
       B(-3.74,17.71,.36*j,.15,4.57,.102,j%3?0xbf6944:beam);
     }
     B(-3.59,20.08,0,1.86,.256,7.78,teal);
     B(0,20.08,-3.64,7.94,.22,1.39,teal);
     for(const y of [15.41,20.21]){
       rail([-4.53,y,-4.19],[-4.53,y,4.16],6);
       rail([-4.53,y,-4.19],[4.28,y,-4.19],6);
     }
     for(const d of [-.46,.46])B(-4.67,8,d,.11,15.29,.11,bronze);
     for(let i=0;i<35;i++)B(-4.67,1.11+.398*i,0,.124,.086,.94,bronze);
     const dz=27;
     bridge([0,16.31,1],[-7.4,6.88,dz],13);
     for(const q of [-1,1]){
       B(-7.37+q*1.27,1.68,dz,.47,10.65,.48,teal);
       L([-7.37+q*1.27,.29,dz],[-7.37-q*1.27,6.44,dz],.21,oxide);
     }
   }
 }
 const list=[[10218,1,86,.94,2],[20203,-1,54,1.05,2],[32373,-1,65,.79,3],
   [44298,1,64,.88,4],[57173,1,47,.88,3,true],[57328,1,70,.83,4],[67448,1,61,.69,3],
   [79188,-1,34,.94,2,true],[103197,1,49,.92,4,true]];
 for(const row of list)if(here(row[0])){works(...row);yield}
 markers(start,length,1626,779,381,61,(u,k,s)=>{
   if(s<1330||s>107460||abs(s-91044)<785||headworks.some(q=>abs(q[0]-s)<410)||wind(k,27)<.24)return;
   works(s,wind(k,30)>.52?1:-1,34+35*wind(k,7),.62+.53*wind(k,13),2+floor(3*wind(k,4)),false);
 });
 yield;
}

// Pools follow route coordinates: no colour jump while the rider passes a
// lock. Keep the original projected reflections and seam with the marsh.
export function brineBasins(material) {
 material.fragmentShader=material.fragmentShader.replace('gl_FragColor=vec4(c,1.);',`
   float evap=.5+.31*sin(.00119*s+1.1)+.19*cos(.0034*s-.41);
   float pink=max(1.-smoothstep(395.,1170.,abs(s-57162.)),1.-smoothstep(271.,908.,abs(s-10075.)));
   float deep=1.-smoothstep(320.,947.,abs(s-91047.));
   float bloom=smoothstep(.1,.82,.63*plume+.37*swell);
   vec3 waterTint=mix(vec3(.93,.84,.77),vec3(.52,.73,.69),evap);
   vec3 bright=mix(vec3(.99,.89,.80),vec3(.85,.53,.43),bloom);
   vec3 bath=mix(waterTint,bright,pink);
   float wash=(.23+.16*evap+.23*pink)*(1.-deep);
   vec3 still=c*mix(vec3(1.,.96,.89),vec3(1.24,.84,.77),pink);
   still=mix(still,bath*(.37+.69*dot(c,vec3(.26,.52,.22))),wash);
   still=mix(still,c*vec3(.61,.68,.72)+vec3(.019,.033,.057),deep);
   c=mix(c,still,smoothstep(7.,97.,s)*(1.-estuary));
   gl_FragColor=vec4(c,1.);`);
}

function* reefs(ctx,b,skin){
 const {road,anchor,start,length,low,ground}=ctx,level=-anchor.y;
 const {point,join,tri}=skin;
 const p=(s,x,h)=>road(s-start,x).setY(level+h);
 // Shells of dried, tilted salt. Shared ridgelines catch the light while
 // the lower steps are cut through the plane of the brine.
 const shelves=[
   [79,-1,13.56,25,1.17,1.9,9],[122,-1,19,26,.58,2.8,3],[118,1,13,16,.37,1.08,3],
   [57130,-1,12.9,23,.64,2.2,4],[57139,-1,18.9,32,1.33,2.99,2],[57184,-1,24.4,43,.9,5.2,13],
   [57238,-1,14.8,38,.52,2.3,61],[91031,1,11.69,25,1.36,1.85,17],[91052,1,15.2,37,2.15,2.8,5],
   [91087,1,11.3,21,.82,1.87,6],[91107,-1,25,32,.48,2.1,3]
 ];
 markers(start,length,161,79,51,181,(u,k,s)=>{
   if(s<503||s>107610||shelves.some(q=>abs(q[0]-s)<57))return;
   const f=wind(k,7)<.5?-1:1,x=11.3+8.6*wind(k,31);
   if(ground(u,x*f).y-level>.06)return;
   shelves.push([s,f,x,9+15*wind(k,31),.44+.67*wind(k,1),1.55+wind(k,13),k]);
 });
 for(const [s,f,x,len,h,w,k] of shelves){
   if(s<start||s>=start+length)continue;
   const n=Math.ceil(len*(low?.93:1.89));
   let old;
   for(let j=0;j<=n;j++){
     const t=2*j/n-1,u=s+t*len;
     const r1=wind(k,j),r2=wind(j,k+18),q=.42*sin(t*5+k)+.18*sin(t*12)+.22*cos(t*21+k);
     const spread=smooth(.02,.46,1-abs(t))*(.82+.18*q+.18*sin(8*t+k)+.23*r2);
     const rise=h*spread*(.67+.22*r1+.18*sin(t*9.4)+.14*q);
     const x0=max(8.9,x+.81*q*w+.38*sin(t*16)+.24*r1);
     const row=[];
     for(const [r,y,c] of [[-1.21,-.74,0x544637],[-1.16,.14,0x8e6a57],[-1.13,.28,0xffefe2],[-.56,.31,0xf6f6eb],
       [-.42,.47,0x7f5943],[-.58,.56,0xa79786],[-.54,.73,0xf2d2ab],[-.41,.83,0xfff8e6],[.28,.94,0xfbf8e8],
       [.46,.51,0xc9b29a],[.79,.34,0xead7b9],[1.1,-.52,0x6d5c4d]]){
       const r3=wind(j+71,11*r+k);
       const pos=max(7.18,x0+w*spread*(r+.13*(r3-.5)+.12*q*y));
       const high=y<0?y:-.1+rise*(y+.17*(r3-.5));
       row.push(point(p(u+.46*r3,f*pos,high),c,.76+.28*r2+.085*r3));
     }
     if(old)for(let r=1;r<row.length;r++)join(old[r-1],old[r],row[r],row[r-1]);
     old=row;
     if(j%2===0&&!low){
       const d=max(7.11,x0-w*spread*(1.01+.61*r2));
       const a=.14+.62*r1;
       b.poly(p(u,f*d,-.075),a*1.9,a*.99,a*1.65,blendTint(0xe3c8a8,0xfff8e9,r2),[.42,r1*PI,r2*.51]);
     }
   }
   yield;
 }
 // The stranded vessel still has a broken mooring pier. A widely spaced
 // tide gauge and missing boards reveal the water behind the piles.
 function jetty(s,f,x,count,gap,pipe){
   const pt=(u,d,h)=>p(s+u,f*(x+d),h);
   const box=(u,d,h,a,bh,l,c)=>b.box(pt(u,d,h),a,bh,l,c);
   const L=(a,d,t,c,m)=>b.line(pt(...a),pt(...d),t,c,m);
   let last;
   for(let i=0;i<count;i++){
     const u=i*gap;
     for(const d of [-.76,.76]){
       const y=1.51+wind(i,d+41)*.73;
       L([u,d,-2.27],[u,d,y],.31,beam,'rod');
       box(u,d,y-.14,.369,.156,.369,i%3?chalk:oxide);
       if(i){
         L([u,d,.92],[u-gap,d,.92],.205,cork);
         L([u-gap,d,.87],[u,d,-.27],.136,beam);
       }
     }
     box(u,0,.82,2.03,.287,.31,beam);
     if(!i)continue;
     if(pipe){
       for(const [h,r,c] of [[1.39,.64,teal],[1.71,.3,oxide]]){
         L([u-gap,0,h],[u,0,h],r,c,'rod');
         L([u-.26,0,h],[u-.09,0,h],r*1.26,tin,'rod');
       }
     } else {
       for(let j=0;j<12;j++){
         if(i===2&&(j===4||j===8))continue;
         box(u-gap*(j+.5)/12,0,1.07,1.91,.14,gap/12*.93,blendTint(beam,0xc99965,wind(i,j)));
       }
       if(i%4!==2){
         L([u-gap,-.76,1.78],[u-gap*.51,-.76,1.54],.066,soot);
         L([u-gap*.51,-.76,1.54],[u,-.76,1.78],.066,soot);
       }
     }
   }
   if(pipe)L([0,0,1.4],[0,0,-.4],.64,teal,'rod');
 }
 if(start<=91020&&start+length>91020)jetty(91020,-1,9.06,7,3.47,false);
 if(start<=57118&&start+length>57118)jetty(57118,1,9.6,9,3.31,true);
 if(start<=72&&start+length>72)jetty(72,1,10.1,6,3.68,false);
}
