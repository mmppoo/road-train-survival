import {ZONE_METRES,worldFor} from './world-route.js';
const meta=[
 ['coast','悬崖海岸','从灯塔沿海岸线出发',0x4578d8,0xe8b090,0x8b99cc,0xb9a446,0xc1a063,0x826444,0xffe3a0,232,1.23,1.46,.10],
 ['night','极光山口','最后的灯火',0x183254,0x497491,0x38506c,0x2f485a,0x40536b,0x242e44,0xedca7e,51,1.16,1.14,.20],
 ['snow','雪岭','风雪中的望哨',0x758ebc,0xf4cfa1,0xa1bad4,0xd2dae9,0xbbcadc,0x7d95b6,0xe8bf73,133,1.06,1.29,.22],
 ['rain','暴雨大桥','穿过风暴眼',0x304959,0x97aeb2,0x647f8b,0x46656a,0x48575b,0x333d47,0xe8d7b1,12,.72,.49,.93],
 ['wasteland','赤沙废土','盐湖旧道和最后的油站',0x78485b,0xf7a169,0xc9846c,0xc98950,0xad744b,0x51413d,0xefcc78,76,.89,.80,.05],
 ['city','空城黎明','东湾环线',0x6f809a,0xeebb94,0x8a90a3,0x6f725b,0x77736b,0x494f59,0xe6d0a6,18,.38,.46,.35],
 ['mines','矿镇峡谷','塔架、工区与岩壁深处',0x687b87,0xd5a885,0xa68f85,0x8c7b61,0x89725f,0x555157,0xe9c483,61,1.07,1.10,.15],
 ['volcanic','火山熔岭','玄武岩原与余烬',0x663b50,0xf29461,0xac6369,0x665153,0x6d5049,0x382f3e,0xffc37f,121,1.24,1.38,.03],
 ['salt','盐湖镜面','越过白色地平线',0x6e93c9,0xffd8bd,0xb8c9cf,0xddd7cd,0xc8beb1,0x7a8494,0xf9e2b4,9,.51,.30,.78],
 ['wetland','雾泽水乡','渡过闸门与苇洲',0x658d92,0xc9c9a4,0x91afa9,0x647b40,0x77754e,0x566465,0xe7d3a5,5,.68,.33,.64],
 ['forest','深林云径','森林深处的风和雾',0x4b7b87,0xc9cfab,0x819c8c,0x5f8139,0x807554,0x615444,0xe7cc97,83,1.24,1.18,.17],
 ['upland','天风高原','开往远山的旧驿道',0x4b73c4,0xf1bd9d,0x8ca4c9,0xb19349,0xa58b5e,0x6b5a4f,0xefd495,304,1.35,1.59,.08],
 ['cyberpunk','赛博朋克 · 霓雨环城','高架雨线与失联的多层街区',0x202446,0xa7688d,0x5c577d,0x484c5e,0x4f5861,0x333741,0x9de4e3,62,.56,.30,.83],
 ['alien','外星 · 珍珠裂谷','潮汐盐岸、月蚀拱台与琉璃遗址',0x67758a,0xd6b092,0x9b93a4,0x97877c,0x8a8691,0x5a5361,0xc4e5d8,123,1.11,1.10,.11],
 ['otherworld','异世界 · 云境王道','穿过梯田、云上石桥和日照下的悬浮古城',0x577aa1,0xe8c6ae,0x9fabb2,0x798b55,0x929575,0x766955,0xf4d9a8,280,1.18,1.29,.26]
];
const rgb=(sky,horizon,fog,ground,shoulder,asphalt,lane)=>({sky,horizon,fog,ground,shoulder,asphalt,lane});
export const catalogue=meta.map(([id,label,subtitle,sky,horizon,fog,ground,shoulder,asphalt,lane,baseElevation,curvature,elevation,wetness])=>
 ({id,label,subtitle,length:ZONE_METRES,palette:rgb(sky,horizon,fog,ground,shoulder,asphalt,lane),baseElevation,curvature,elevation,wetness,halfWidth:id==='coast'?2.65:id==='city'?5.38:4.15}));
export async function loadWorld(){
  // Loading source code does not create any scene, assets or GPU resources.
  const modules=await Promise.all(catalogue.map(async spec=>{
    let module;
    try{module=await import('./zones/'+spec.id+'.js');}
    catch(err){return {spec,prototype:true,loadError:err};}
    if(module.spec?.id!==spec.id)throw new Error('Zone profile mismatch: '+spec.id);
    return {...module,spec:{...spec,...module.spec,palette:{...spec.palette,...module.spec.palette}}};
  }));
  const world=worldFor(modules);
  world.pending=modules.filter(x=>x.prototype).map(x=>x.spec.id);
  return world;
}
