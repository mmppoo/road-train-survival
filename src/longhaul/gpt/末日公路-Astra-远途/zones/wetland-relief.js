import {smooth,blendTint as mix} from './waterside-kit.js';
const {max,min,abs,sin,cos}=Math;

// Raised clay crossings, surveyed at their crests. The old alignments pass
// behind / below the new levee. Tie into the existing road at zero slope.
// [crest station, lift, upstream transition length, downstream length]
const dikes=[
 [1110,5.8,273,224],[3695,4.3,178,240],[4698,5.2,194,219],[7030,6,270,250],
 [8905,3.7,280,243],[10881,8.2,340,246],[13860,4.3,180,260],[16800,6,303,215],
 [19570,4.5,213,220],[21965,7.4,304,240],[24515,4.3,221,220],[26300,5.6,231,180],
 [29950,5,359,237],[33108,6.2,232,220],[34998,3.3,141,173],[38420,3.6,178,180],
 [42215,5.4,189,194],[45072,7.9,322,249],[47337,7.3,367,274],[49298,4.6,210,180],
 [52325,5.9,212,254],[54010,5.2,202,199],[56212,9,427,253],[57999,4.3,167,170],
 [60100,6.9,246,190],[62340,7.2,297,213],[65261,4.51,225,176],[68059,6.3,315,228],
 [70674,5.54,249,234],[73800,6.3,255,203],[76210,5.44,231,258],[79049,7.31,289,218],
 [80890,4.56,206,175],[82468,4.3,305,239],[84196,8.75,335,273],[87104,4.2,185,152],
 [89146,5.12,300,207],[90940,6.5,301,196],[94246,4.8,219,277],[97020,4.37,232,167],
 [99530,6.84,270,241],[102053,8.52,373,231],[103725,4.02,195,238],[105448,5.6,245,254]
];
export function embankment(s){
 if(s<710||s>106000)return 0;
 let lo=0,hi=dikes.length;
 while(lo<hi){const m=(lo+hi)>>1;if(s>dikes[m][0]+dikes[m][3])lo=m+1;else hi=m;}
 if(lo===dikes.length)return 0;
 const [crest,rise,up,down]=dikes[lo];
 const t=(s-crest)/(s<crest?-up:down);
 return rise*(1-smooth(0,1,t));
}

// Shoreline terraces, interrupted by eroding side channels. Each pool has
// a lee-side gravel spur/island, a channel and a higher wooded scarp. The
// slope of that scarp faces the player, not parallel to the road.
const tideCache=new Map();
export function shores(s,f){
 const k=s*2+(f<0?.123:0);
 if(tideCache.has(k))return tideCache.get(k);
 if(tideCache.size>3072)tideCache.clear();
 const inlet=1-smooth(80,270,abs(s-128));
 const bird=1-smooth(109,331,abs(s-56382));
 const gate=1-smooth(94,253,abs(s-102205));
 const front=max(bird,gate,inlet);
 const far=f>0?max(inlet,bird):gate;
 const q=.52+.31*sin(.00314*s+f*1.83)+.17*cos(.0117*s+f*.66);
 const open=max(far, (1-front)*smooth(.47,.95,q));
 const wall=1-open;
 const shoal=40+9*cos(.031*s+f*2.4)+7*sin(.017*s-1)+18*open;
 const sill=93+sin(.0091*s+f*2.19)*34+cos(.0231*s-f*1.64)*13+open*36;
 const ch=1-smooth(12,94,abs(s-56361));
 const lock=1-smooth(18,57,abs(s-102179));
 const cross=1-smooth(14,45,abs(s-83));
 const right=f===1;
 const cut=max(open*.77,front*.99);
 const depth=right?max(40*lock,38*cross,41*ch):max(36*ch,31*lock,28*cross);
 const channel=max(depth,(21+18*open+10*sin(s*.0201+f*1.54)+7*cos(s*.041+1.2))*cut);
 const lip=21*wall+6+16*(.49+.31*sin(.0162*s+f*1.87)+.2*sin(.044*s+f*1.5));
 const ridge=136+31*sin(s*.0052+f*1.9);
 const result={far,open,wall,sill,shoal,channel,cut,lip,ridge,front,ch,lock,cross};
 tideCache.set(k,result);
 return result;
}
export function escarpment(s,e,f,base,old){
 if(e<.68)return old;
 const {sill,wall,open,lip,shoal,front,channel,cut,ridge}=shores(s,f);
 let h=old+base;
 if(e<145){
  const wet=smooth(1.1,5.2,e)*(1-smooth(channel*.81,channel+9,e))*cut;
  const low=-3.6+.37*sin(e*.37+s*.055)+.21*sin(e*.64+s*.13);
  h+=(min(h,low)-h)*wet;
  // Inner edge falls early; avoid a dead flat shoulder occluding the shore.
  const fall=smooth(.68,3.31,e)*(1-smooth(4.1,8.1,e));
  h-=(.72+.16*base+.22*cos(s*.137+f))*fall;
  // Separate spits of silvery mud cap the outer bend, not the landing sites.
  const bar=smooth(.11,.73,sin(.031*s+f*1.27)+.24*sin(.089*s+1));
  const ribbon=bar*(1-smooth(3.8,12+1.8*cos(.032*s+2.61),abs(e-shoal)))*smooth(channel,channel+7,e);
  h+=(max(h,.59+1.39*bar)-h)*ribbon;
  const branch=smooth(20,40,e)*(1-smooth(106,145,e))*(1-smooth(2.9,13,abs(e-shoal-18)))*open;
  h+=(min(h,-2.95)-h)*branch;
 }
 if(e>25){
  const strike=e-sill+9*sin(s*.027+e*.032);
  const rib=smooth(-39,2,strike)*(1-smooth(12,66,strike));
  const notch=.51+.28*sin(.0131*s+f*1.52+e*.006)+.21*cos(.0376*s-e*.049);
  const side=lip*(.41+.59*notch)*rib;
  const step=(8+16*wall)*smooth(.42,1,notch)*smooth(-29,7,strike)*(1-smooth(8,42,strike));
  h+=smooth(25,61,e)*(side+step);
  // Older terraces visible beyond the wooded scarp, split by the valley.
  const x=e-1.4*ridge;
  const fold=.57+.31*sin(.0087*s+e*.0131-f)+.12*cos(.032*s-e*.021);
  h+=smooth(-84,11,x)*(1-smooth(34,149,x))*(21+37*wall)*fold;
  h+=smooth(207,440,e)*(1-smooth(585,862,e))*(52+58*open)*(.44+.29*cos(.0047*s+.007*e+f*2.11)+.24*sin(.013*s-.021*e));
 }
 return h-base;
}
export function terraceColor(s,e,f,c){
 const key=.45+.31*sin(e*.112+s*.038)+.22*cos(e*.27+s*.091);
 const tone=mix(0x4a652f,0xb2b653,key);
 const shore=mix(0x937643,0xccbb75,key);
 const {sill}=shores(s,f);
 let d=mix(shore,tone,smooth(3.1,12,e));
 d=mix(d,mix(0x496342,0x87a253,key),smooth(sill-14,sill+26,e));
 d=mix(d,0x496568,smooth(175,398,e));
 return mix(c,d,.67*smooth(.13,1.5,e));
}
