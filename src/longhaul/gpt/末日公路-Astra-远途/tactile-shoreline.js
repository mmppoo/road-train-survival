// Offline, authored glTF model. Imported grouped by physical material, with
// a real vault and individually chamfered load-bearing courses.
import {GLTFLoader} from '../../../../vendor/three/addons/loaders/GLTFLoader.js';
import {fieldStock} from './zones/highland-field-material.js';
const book=new WeakMap(),asset=new URL('./assets/craft/alpine-culvert.glb',import.meta.url);
export function loadShorelineCraft(T){
 if(!book.has(T))book.set(T,new GLTFLoader().loadAsync(asset.href).then(g=>{
   const root=g.scene;
   for(const o of root.children)o.name=o.name+' · offline';
   root.traverse(o=>{if(o.isMesh){o.geometry.userData.keepAcrossChunks=true;o.geometry.computeBoundingBox();}});
   return root;
 }));
 return book.get(T);
}
const selected={lo:54945.2,x:6.82,angle:-.38,scale:.87};
const materials=new WeakMap();
function linkCraft(art){
 let known=materials.get(art.atlasStock);
 if(known)return known;
 known=new Map();materials.set(art.atlasStock,known);return known;
}
function craftMaterial(art,original){
 const T=art.THREE,p=art.atlasStock,found=linkCraft(art);
 if(found.has(original))return found.get(original);
 const name=(original?.name??'').toLowerCase(),stone=name.includes('stone'),wood=name.includes('oak'),metal=name.includes('iron')||name.includes('copper');
 const kind=wood?'wood':stone?'wall':null;
 let m;
 if(kind){
  m=fieldStock(T,p,kind).clone();m.color.copy(original.color);
  if(wood){m.roughness=.90;m.color.multiplyScalar(1.57);}
  else{m.roughness=.90;m.color.multiplyScalar(1.29);}
 }else m=original.clone();
 if(name.includes('mortar')){m.roughness=1.;m.color.multiplyScalar(.73);}
 if(metal){m.roughness=.75;m.metalness=.28;}
 m.side=T.FrontSide;m.userData.keepAcrossChunks=true;art.atlasShade(m,.83);
 found.set(original,m);return m;
}
export function addShorelineCraft(art){
 if(art.zone.id!=='upland'||!art.tactileKit||!art.atlasStock)return;
 const s=selected.lo,u=s-art.start;
 if(u<0||u>=art.length)return;
 const q=art.ground(u,selected.x),root=art.tactileKit.clone(true);
 root.name='Hand-set alpine culvert · recessed oak shutter';
 root.rotation.y=selected.angle;
 root.position.copy(q);root.position.y-=.06;
 root.scale.setScalar(selected.scale);
 root.traverse(o=>{if(o.isMesh)o.material=Array.isArray(o.material)?o.material.map(m=>craftMaterial(art,m)):craftMaterial(art,o.material);});
 art.group.add(root);
}
