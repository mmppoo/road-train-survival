import * as THREE from '../../../../../vendor/three/three.module.min.js';
import { center, surface, altitude, clock, origin, roll, smooth, mix, sin, min, max } from './world.js';
import { landscape, ocean } from './coast.js';
import { capes } from './capes.js';
import { sky, clouds } from './sky.js';
import { ridge } from './ridge.js';
import { motorcycle } from './motorcycle.js';
import { lens } from './lens.js';

const params = new URLSearchParams(location.search);
const testing = params.has('test');
const low = matchMedia('(pointer:coarse)').matches || navigator.hardwareConcurrency<=4 || params.get('q')==='low';
const renderer = new THREE.WebGLRenderer({powerPreference:'high-performance'});
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.info.autoReset = false;
const canvas = renderer.domElement;
canvas.setAttribute('aria-label','悬崖公路。按住屏幕左侧或右侧转向，也可使用方向键或 A、D 键。按 V 或双指轻触切换纯风景。');
document.body.append(canvas);
const meter = document.querySelector('output');
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(65,1,.15,5900);
const sun = new THREE.DirectionalLight(0xfff2cf,3);
sun.castShadow = true;
sun.shadow.mapSize.setScalar(low ? 1024 : 2048);
Object.assign(sun.shadow.camera,{left:-16,right:16,top:16,bottom:-16,near:.1,far:80});
sun.shadow.camera.updateProjectionMatrix();
sun.shadow.bias = -.00022;
sun.shadow.normalBias = .012;
scene.add(sun,sun.target);
const updateSky = sky(scene), updateIslands=capes(scene), updateCoast = landscape(scene,low,clouds), reflect = ocean(scene,low);
const state = {low,seams:0,seamErrors:0};
const updateRidge = ridge(scene,low,testing ? state : null), bike = motorcycle(scene), film = lens(renderer,scene,camera);
const viewport = new THREE.Vector2();
let portrait, quality = 1;
function resize() {
  const width = canvas.clientWidth, height = canvas.clientHeight;
  portrait = width<height;
  camera.aspect = width/height;
  camera.fov = portrait ? 79 : 58;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(min(devicePixelRatio,low ? 1.45 : 1.5,Math.sqrt(1750000/(width*height)))*quality);
  renderer.setSize(width,height,false);
  renderer.getDrawingBufferSize(viewport);
  film.resize(viewport.x,viewport.y);
}
addEventListener('resize',resize);
resize();

const keys = new Set();
let pointer = 0, active = null, touchThrottle = 0, touchY = 0;
let paused = false, automatic = true, cameraBlend = 1;
let scenery = params.get('view')==='scenery';
function toggleScenery(){
  scenery=!scenery;
  if(paused)draw();
}
function pause() {
  paused=!paused;
  last=0;
  meter.hidden=scenery && !paused;
  meter.textContent=paused?'已暂停':'';
}
function turn(event) {
  if (active!==event.pointerId) return;
  pointer = event.clientX<innerWidth*.5 ? -1 : 1;
  const drag=(touchY-event.clientY)/Math.min(125,innerHeight*.23);
  touchThrottle=Math.abs(drag)<.15?0:max(-1,min(1,drag));
  if(Math.abs(drag)>.35 && Math.abs(event.clientX-innerWidth*.5)<innerWidth*.24) pointer=0;
}
canvas.onpointerdown = event => {
  if(active!==null){
    if(event.pointerType==='touch' && active!==event.pointerId){
      pointer=0; touchThrottle=0; active=null;
      toggleScenery();
    }
    return;
  }
  if(paused){pause();return;}
  active = event.pointerId;
  touchY = event.clientY;
  canvas.setPointerCapture(active);
  turn(event);
};
canvas.onpointermove = turn;
canvas.onlostpointercapture = canvas.onpointercancel = canvas.onpointerup = event => {
  if (event.pointerId===active) { pointer = 0; touchThrottle=0; active = null; }
};
addEventListener('keydown',event=>{
  if(event.code==='Space'&&!event.repeat)pause();
  if(event.code==='KeyV'&&!event.repeat)toggleScenery();
  if(event.code==='KeyC'&&!event.repeat)automatic=!automatic;
  keys.add(event.code);
});
addEventListener('keyup',event=>keys.delete(event.code));
addEventListener('blur',()=>{keys.clear();pointer=0;touchThrottle=0;active=null;last=0;});

const forward = new THREE.Vector3(), right = new THREE.Vector3(), normal = new THREE.Vector3();
const target = new THREE.Vector3();
const lightOffset = new THREE.Vector3(22,26,-14);
const rate = testing ? min(20,max(1,Number(params.get('rate'))||1)) : 1;
let distance = testing && Number.isFinite(+params.get('d')) ? max(0,+params.get('d')) : 0, speed = 21, steering = 0, offset = 0;
let frame = 0, last = 0, since = 0, measured = 0, fps = 0;
function draw() {
  renderer.info.reset();
  const previousOrigin = origin.value;
  origin.value = Math.floor(distance/3072)*3072;
  const road = updateRidge(distance,offset,scenery), coast = updateCoast(distance);
  const slope = (altitude(distance+.7)-altitude(distance-.7))/1.4;
  const turn = (center(distance+.7)-center(distance-.7))/1.4;
  const bend = (center(distance+5)+center(distance-5)-2*center(distance))/25;
  forward.set(turn,slope,-1).normalize();
  right.set(1,0,turn).normalize();
  normal.crossVectors(right,forward).normalize();
  const body = bike.body;
  body.visible=!scenery;
  meter.hidden=scenery && !paused;
  body.position.set(center(distance)+offset,surface(offset,distance)+.009,origin.value-distance);
  body.rotation.set(Math.atan2(slope,Math.hypot(1,turn)),-Math.atan(turn)-steering*.094,-steering*.24-bend*5,'YXZ');
  bike.spin(distance,steering+bend*8);
  sun.target.position.copy(body.position).addScaledVector(forward,6);
  sun.position.copy(sun.target.position).add(lightOffset);
  // Keep a steady chase camera during input. A free-running camera eases
  // back at different overlooks rather than pulling out at a fixed interval.
  const cycle = distance%1000 - 105*roll(1000*Math.floor(distance/1000),1000,18);
  const wide = cameraBlend*smooth(416,544,cycle)*(1-smooth(601,728,cycle));
  const swing = wide*(portrait ? .58 : 1);
  const boom = (portrait ? 5.43 : 7.34) + wide*(portrait ? 6 : 11);
  camera.position.copy(body.position).addScaledVector(forward,-boom)
    .addScaledVector(normal,(portrait?2.85:2.88)+wide*7.3)
    .addScaledVector(right,.18+sin(distance*.018)*.54+swing*6-offset*.38-1.32*(1-smooth(12,87,distance)));
  target.copy(body.position).addScaledVector(normal,1.87+wide*1.5).addScaledVector(right,-.09-offset*.42);
  camera.lookAt(target);
  camera.rotateZ(-steering*.054-bend*1.35+sin(distance/45)*.026);
  updateSky(camera);
  updateIslands(distance);
  renderer.shadowMap.autoUpdate = false;
  if (previousOrigin!==origin.value || frame%(low?4:2)===0) reflect(renderer,camera);
  renderer.shadowMap.needsUpdate = true;
  film.draw(forward,speed);
  frame++;
  if (!paused && !scenery && frame%4===1 && !(testing&&params.has('stats'))) meter.innerHTML=`<strong>${Math.round(speed*3.6)}</strong> km/h <small>${(distance/1000).toFixed(2)} km</small>`;
  if (testing && params.has('stats') && frame%12===1)
    meter.textContent = Math.round(fps)+' FPS  ·  '+Math.floor(distance)+' m  ·  '+state.seamErrors+' 接缝异常';
  if (testing) Object.assign(state,{distance,scenery,frame,speed,steering,offset,road,coast,fps,quality,wide,geometries:renderer.info.memory.geometries,
    textures:renderer.info.memory.textures,triangles:renderer.info.render.triangles,calls:renderer.info.render.calls});
}
function tick(now) {
  const delta = last ? min((now-last)/1000,.1) : 0;
  last = now;
  if(paused){requestAnimationFrame(tick);return;}
  const control = pointer || Number(keys.has('ArrowRight')||keys.has('KeyD'))-Number(keys.has('ArrowLeft')||keys.has('KeyA'));
  cameraBlend=mix(cameraBlend,automatic && !control && active===null ? 1 : 0,1-Math.exp(-delta*1.65));
  steering = mix(steering,control,1-Math.exp(-delta*7));
  offset = max(-1.13,min(1.13,offset+steering*delta*2.13));
  const goal = (keys.has('ArrowDown')||keys.has('KeyS')) ? 9 : (keys.has('ArrowUp')||keys.has('KeyW')) ? 32 : 21+11*touchThrottle;
  speed = mix(speed,goal,1-Math.exp(-delta*2));
  clock.value += delta*rate;
  distance += delta*speed*rate;
  draw();
  measured++;
  if (!since) since = now;
  if (now-since>=2000) {
    fps = measured*1000/(now-since);
    if (fps<32 && quality>.68 && rate===1) {quality=max(.66,quality-.12);resize();}
    if (fps>56 && quality<1 && rate===1) {quality=min(1,quality+.03);resize();}
    since = now;
    measured = 0;
  }
  requestAnimationFrame(tick);
}
if (testing) window.road = state;
if (testing && params.has('still')) {
  window.seekRoad = value => { distance=value; clock.value=value/21; frame=0; draw(); };
  window.seekRoad(distance);
} else requestAnimationFrame(tick);
