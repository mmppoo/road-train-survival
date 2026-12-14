// Remains of a shallow evaporation comb and weight station. Mineral-stained
// timbers and white pans are separate solids beside the existing real brine
// plane. No second water material or fake reflection is added here.
export const transferSlip={s:867.32,side:1,gate:17.3};
export function buildBrineTransferSlip(ctx,b){
 const {start,length,road,ground,widthAt,low,anchor}=ctx;
 const u=transferSlip.s-start;
 if(u<19||u>length-37)return false;
 const {box,line}=b;
 const edge=widthAt(u);
 if(edge>6.1)return false;
 const X=transferSlip.gate;
 const p=(s,x,y)=>road(u+s,x,y);
 const g=(s,x,h=0)=>ground(u+s,x,h);
 const flat=Math.max(-anchor.y+.182,...[0,7,14].flatMap(s=>[12.7,20,23.4].map(x=>g(s,x).y+.14)));
 const Q=(s,x,h)=>p(s,x).setY(flat+h);
 const gray=0xb2aa96, salt=0xede8d8, oxide=0x8b694e, tar=0x665f57, paint=0x87928a, copper=0xa18363;
 // Dry shallow lanes: crooked masonry dividers with visible salt crystallization.
 for(let j=0;j<4;j++){
  const x=12.7+j*3.31;
  for(let i=0;i<4;i++){
   const d=i*4.16-4.33+Math.sin(j*1.87+i)*.33;
   const toe=g(d,x,.022), cap=Q(d,x,.107);
   const h=Math.max(.165,cap.y-toe.y+.22);
   box(toe.clone().setY(toe.y+h*.41),.498,h,3.97,j%3===2?0xb8b1a2:gray);
   box(Q(d,x+.08,.189),.522,.048,3.75,i%3?0xdad1c0:salt);
   if(!low)for(const k of [-.8,.63])box(Q(d+k,x-.21,.127),.196,.067,.702,0xe6ddcc,[0,.39+j*.061,0]);
  }
 }
 // Old plank sluice bridge: two joists, shored feet, individual bleached slats.
 for(const x of [X-2.62,X+1.64]){
  for(const d of [-2.1,.96,5.82]){
   const foot=g(d,x,-.15), cap=Q(d,x,.54);line(foot,cap,.205,tar,'rod');
   line(cap,Q(d+1.6,x+.8,.478),.074,oxide,'rod');
   box(foot.clone().setY(foot.y+.184),.51,.212,.52,gray);
  }
  line(Q(-3.10,x,.42),Q(7.71,x,.42),.087,oxide,'rod');
 }
 for(let j=0;j<(low?13:22);j++){
  const d=-2.87+j*(low?.802:.464),angle=.047*Math.sin(j*2.11);
  box(Q(d,X-.39,.503),4.26,.077,low?.75:.41,j%5?gray:0xc0baa4,[0,angle,0]);
 }
 for(const d of [.75,5.51]){
  const x=X+.56;
  line(Q(d,x,.52),Q(d,x,2.10),.108,tar,'rod');
  line(Q(d,x,1.38),Q(d+.22,x-.74,2.09),.066,oxide,'rod');
 }
 line(Q(.66,X+.52,2.11),Q(5.58,X+.52,2.09),.151,oxide,'rod');
 // Live-looking geometry with an obviously abandoned corroded gate wheel,
 // suspended hook and the weathered warning board facing the highway.
 const d=3.81,x=X+.31,h=1.67;
 for(let j=0;j<(low?8:12);j++){
  const step=Math.PI*2/(low?8:12),a=j*step,n=a+step;
  line(Q(d+.391*Math.sin(a),x,h+.391*Math.cos(a)),Q(d+.391*Math.sin(n),x,h+.391*Math.cos(n)),.037,copper,'rod');
  if(j%2===0)line(Q(d,x,h),Q(d+.391*Math.sin(a),x,h+.391*Math.cos(a)),.021,tar,'rod');
 }
 line(Q(d+.023,x+.17,h),Q(d+.021,x-.17,.26),.047,oxide,'rod');
 box(Q(5.1,X-2.82,1.349),.092,.578,1.29,paint);
 for(let j=0;j<3;j++)box(Q(4.69+.35*j,X-2.88,1.34),.044,.084,.197,salt,[.16,.15,0]);
 return true;
}
