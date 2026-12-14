// Highland field study: a true metre-scale pass and view corridor. Only the
// marked 1.536 km are rebuilt. Past the sample the existing world is exact.
export const FIELD_END=1536;
const sat=x=>Math.max(0,Math.min(1,x));
const smooth=(a,b,x)=>{const f=sat((x-a)/(b-a));return f*f*(3.-2.*f);};
const {sin,cos,exp,abs,sign}=Math;
export const highlandWeight=s=>smooth(-117,80,s)*(1-smooth(1315,FIELD_END,s));
export const fieldHold=s=>s>=0&&s<FIELD_END;
const nodes=[[0,0,0],[39,-1.7,1.4],[88,-8.6,0.45],[147,-24.1,-4.2],[245,-38.3,-10.2],[351,-34.2,-13.9],[497,-11.8,-9.4],[607,7.8,-4.2],[733,6.5,-2.6],[879,-12.2,-6.1],[1040,-27.7,-8.4],[1216,-11.4,-4.1],[1388,-2.1,-.6],[FIELD_END,0,0]];
function align(s,k){
 if(s<=nodes[0][0]||s>=nodes.at(-1)[0])return 0;
 let i=0;while(i<nodes.length-2&&s>=nodes[i+1][0])i++;
 const a=nodes[i],b=nodes[i+1],P=nodes[Math.max(0,i-1)],q=nodes[Math.min(nodes.length-1,i+2)];
 const d=b[0]-a[0],t=(s-a[0])/d,t2=t*t,t3=t2*t;
 const a0=i<=0?0:(b[k]-P[k])/(b[0]-P[0]),b0=i>=nodes.length-2?0:(q[k]-a[k])/(q[0]-a[0]);
 return (2*t3-3*t2+1)*a[k]+(t3-2*t2+t)*d*a0+(-2*t3+3*t2)*b[k]+(t3-t2)*d*b0;
}
export function highlandRoad(s,p){
 if(!fieldHold(s))return p;
 const w=highlandWeight(s),width=3.12+.17*sin(s*.014+.37)+.14*cos(s*.0091);
 return {x:p.x+align(s,1),y:p.y+align(s,2),w:p.w+(width-p.w)*w};
}
export function streamAcross(s){return -35.2-10.1*sin(s*.0052+.9)-3.8*cos(.0211*s);}
export function streamDepth(s){return 14.7+6.1*sin(s*.0047+.26);}
export function highlandLand(s,x,e,base,previous,N){
 const w=highlandWeight(s);
 if(w<.0001||e<=0)return previous;
 const side=sign(x),e0=e-.7*sin(s*.046+x*.034);
 const coarse=smooth(5,38,e);
 const rockTurn=.57+.43*cos(s*.0053-.48);
 const highShoulder=side>0?1:0;
 const ditch=side<0?1:0;
 const bluff=highShoulder*(5.7+6.9*rockTurn)*smooth(4.1,20.6,e0)*(1-.44*smooth(26.4,57.4,e0));
 const talus=highShoulder*(2.9+2.92*sin(s*.00731))*(smooth(6.7,12.2,e0)-smooth(17.6,26.6,e0));
 const valley=-ditch*(10.2+5.7*sin(.0037*s+1.81))*smooth(3.7,35.4,e);
 const roll=N(s+x*.46,141,431)*9.26+N(s+x*.59,418,4178)*12.8;
 const far=smooth(46,126,e)*(49.1*N(s*.632+x*1.02,232,47407)+77.3*N(s*.24+x*.62,448,6107));
 const skyline=smooth(142,420,e)*(51.3+76.1*N(s*.178+x*.86,569,781)+42.1*N(s*.44-x*.68,803,9127));
 const folded=smooth(5,71,e)*(1.02*sin(s*.083+x*.41)+.97*sin(s*.057-x*.317)+2.9*N(s+x*.34,38,913));
 const pavementRill=(1-smooth(3.17,5.4,e))*smooth(.54,1.8,e)*(.38*sin(s*.187+side*.26)-.52);
 const strike=smooth(5,14.0,e0)*(1.-smooth(24,62,e0));
 const flutes=highShoulder*strike*(1.71*sin(.093*s+e0*.48)+1.78*N(s+x*.81,19.7,1221));
 const ridge=-.29*talus*sin(e0*.69+s*.046)+flutes+pavementRill;
 let h=bluff+valley+talus+coarse*roll+far+skyline+folded+ridge;
 if(side<0){
  const r=abs(x-streamAcross(s)),fac=(1-smooth(3.9,10.6,r))*smooth(21,67,s)*(1-smooth(722,1016,s));
  h+=( -streamDepth(s)-.80+2.11*smooth(2.5,7.2,r)-h)*fac;
 }
 return previous+(h-previous)*w;
}
