// Storyboarded chase camera. Height is in metres over the road; shifts
// ease with the course, never jump props or change the route physics.
import {mix,smooth} from './world-route.js';
const base={
 coast:[7.26,2.90,-1.05,58],night:[6.96,2.48,.68,57],snow:[7.82,2.83,-.57,60],
 rain:[6.35,2.47,.24,64],wasteland:[7.55,2.66,-.81,59],city:[6.80,2.59,.63,62],
 mines:[7.72,2.72,-.61,60],volcanic:[7.66,2.85,-.38,61],salt:[8.23,2.63,.35,58],
 wetland:[7.31,2.64,.56,58],forest:[7.08,2.61,-.58,58],upland:[8.32,3.02,-.99,59],
 cyberpunk:[7.6,2.73,.32,64],alien:[8.38,3.05,-.68,60],otherworld:[7.84,2.91,.38,59]
};
const directed={
 coast:[7.26,2.90,-1.05,58,0],
 night:[6.78,3.14,-.88,55,.78],snow:[7.42,3.78,-.89,57,.94],
 rain:[7.25,3.06,.92,61,.72],wasteland:[7.02,3.66,-1.06,55,1.06],city:[7.22,3.48,.99,59,.93],
 mines:[7.02,3.47,-1.04,56,.91],volcanic:[7.23,3.62,-.88,58,.98],salt:[7.4,3.62,-.36,55,.65],
 wetland:[7.41,3.52,.98,56,.9],forest:[6.87,3.10,-.75,56,.57],upland:[7.3,4.40,-.56,56,.87],
 cyberpunk:[7.22,3.42,.84,60,.87],alien:[7.12,3.65,-1.04,57,.93],otherworld:[7.84,2.91,.38,59,0]
};
export function sceneryCamera(left,right,t,local,full,portrait){
 const A=base[left.id]??base.upland,B=base[right.id]??base.upland;
 const a=directed[left.id]??directed.upland,b=directed[right.id]??directed.upland;
 const w=full*(portrait?.54:1),m=n=>mix(mix(A[n],B[n],t),mix(a[n],b[n],t),w);
 // Following broad sweep, not high frequency camera oscillation that
 // makes a view appear to slide instead of revealing genuine parallax.
 const s=mix(a[4],b[4],t)*w;
 const lay=Math.sin(local*.000683+.62)*.47+Math.sin(local*.001713-1.22)*.21;
 return [m(0),m(1),m(2)+s*lay,m(3),s];
}
export function coastSpill(owner,local){
 if(owner.id==='night')return smooth(0,630,local);
 if(owner.id==='forest')return 1-smooth(owner.length-390,owner.length,local);
 if(owner.id==='upland'&&local<2400)return smooth(1470,2240,local);
 return owner.id==='coast'?0:1;
}
