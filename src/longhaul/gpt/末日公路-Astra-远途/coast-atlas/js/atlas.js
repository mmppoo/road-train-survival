// The short artwork stays intact until beyond its visible opening stage.
// Each named bay has a hand-tuned geographical opening and silhouette.
export const landmarks=[
 {km:.52,title:'白浪山脊'},
 {km:9.4,title:'七股云瀑',rise:29,skew:-28,rim:42,shape:'falls'},
 {km:18.6,title:'群帆海湾',rise:-71,skew:38,rim:95,shape:'harbour'},
 {km:29.2,title:'风车盐田',rise:-85,skew:63,rim:63,shape:'mills'},
 {km:39.7,title:'蜂巢边墙',rise:31,skew:-43,rim:37,shape:'walls'},
 {km:50.8,title:'金麦海角',rise:60,skew:29,rim:-38,shape:'farms'},
 {km:61.2,title:'海鸥烟墩',rise:-42,skew:51,rim:-19,shape:'lighthouse'},
 {km:72.4,title:'浪蚀拱门',rise:-75,skew:66,rim:-22,shape:'bridge'},
 {km:84.9,title:'红瓦葡萄港',rise:-100,skew:25,rim:85,shape:'harbour'},
 {km:95.8,title:'萤石暮崖',rise:58,skew:-45,rim:64,shape:'stone'},
 {km:106.7,title:'最后一座灯塔',rise:-61,skew:17,rim:9,shape:'lighthouse'}
];
const bell=(d,p,w)=>Math.exp(-(((d-p)/w)**2));
const fade=x=>{const s=Math.max(0,Math.min(1,(x-3900)/800));return 1-s*s*(3-2*s);};
export function atlasRelief(s){
 let lift=0,steer=0,wall=0;
 for(const mark of landmarks){
  if(!mark.shape)continue;
  const p=mark.km*1000,d=s-p;
  if(Math.abs(d)>4700)continue;
  const f=fade(Math.abs(d)),e=f*bell(s,p-56,1420),lead=f*bell(s,p-129,379);
  lift+=mark.rise*e;
  steer+=mark.skew*(.38*e+.62*lead);
  wall+=mark.rim*f*bell(s,p-17,720);
 }
 return {lift,steer,wall};
}
export function atlasLandmarkAt(s,w=480){
 return landmarks.find(x=>x.shape&&Math.abs(x.km*1000-s)<=w);
}
