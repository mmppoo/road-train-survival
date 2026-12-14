import {loadOrbitalPod} from './future-transit.js';
import {loadShorelineCraft} from './tactile-shoreline.js';
import {atlasTours} from './atlas-tours.js';
import {loadPhotoField} from './zones/highland-field-material.js';
import {THREE} from './world-geometry.js';
import {catalogue,loadWorld} from './zone-registry.js';
import {clamp,ZONE_METRES} from './world-route.js';
import {makeStream} from './stream-engine.js';
const $=id=>document.getElementById(id);
const game=$('game'), params=new URLSearchParams(location.search), testing=params.has('test'),still=testing&&params.has('still');
const originalCoast=!testing||!params.has('terrain');
const prefixStop=108000;
let joinTable;
const low=params.get('q')==='low'||matchMedia('(pointer:coarse)').matches||navigator.hardwareConcurrency<=4;
const rate=testing?clamp(Number(params.get('rate'))||1,1,20):1;
// A copied marker opens exploration mode; it must not overwrite the position
// of a long normal journey on this browser.
const storageMode=params.has('zone')?'preview':'journey';
// Native ride-in positions, in chapter-local kilometres, just before
// the lookouts so the light and weather appear as the player approaches.
const airSpots=Object.freeze({
 coast:[106.625,'灯塔水雾'],night:[1.150,'极光驿站'],snow:[.270,'风雪气象站'],
 rain:[15.125,'雨桥泵房'],wasteland:[104.770,'断桥尘光'],city:[.036,'空城电车站'],
 mines:[.105,'旧矿门灯'],volcanic:[58.713,'火山蒸汽台'],salt:[.790,'白盐木闸'],
 wetland:[1.034,'芦苇水湾'],forest:[55.782,'杉谷漏光'],upland:[.058,'山口岩壁'],
 cyberpunk:[.055,'七号雨线'],alien:[.055,'潮汐天文台'],otherworld:[.055,'云境村口']
});
const saveKey=storageMode==='journey'?'long-haul-astra-relief-save-v11':'long-haul-astra-relief-preview-v11';
let entryLook=null;
let world,engine,zone,distance=0,elapsed=0,speed=21,offset=0,steer=0,time=0,frames=0,paused=false,scenic=params.get('view')==='scenery';
let loading=true,ready=false,error=null,complete=false,activeMenu=false,last=0,lastStore=0,since=0,measure=0,quality=1,noteTimer=0,resetTimer=0,armed=false,lastLandmark='';
const keys=new Set(),touch=new Map(),coastKeys=new Set();
let markerAnchor=null;
let coastFrame,coastJob=0,coastArcSeen=0,transitioning=false;
const inPrefix=d=>originalCoast&&d<prefixStop;
const coastState=()=>coastFrame?.contentWindow?.road;
function relay(code,type='keydown'){
  const w=coastFrame?.contentWindow;
  if(w?.road)w.dispatchEvent(new w.KeyboardEvent(type,{code,cancelable:true,bubbles:true}));
}
function coastInput(){
  const controls=['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyA','KeyD','KeyW','KeyS'];
  for(const code of controls){
    const held=has(code);
    if(held===coastKeys.has(code))continue;
    if(held)coastKeys.add(code);else coastKeys.delete(code);
    relay(code,held?'keydown':'keyup');
  }
}
function removeCoast(){
  coastJob++;coastKeys.clear();coastArcSeen=0;
  coastFrame?.remove();coastFrame=null;
  $('coast-layer').hidden=true;$('stage-screen').hidden=false;
}
async function mountCoast(s){
  if(coastFrame&&still&&coastState()){
    coastFrame.contentWindow.seekRoad(s);coastArcSeen=0;return true;
  }
  removeCoast();engine?.suspend();
  const ticket=++coastJob,iframe=document.createElement('iframe');
  iframe.title='悬崖海岸 · 百公里图册';iframe.tabIndex=-1;
  const query=new URLSearchParams({test:'',d:String(s),rate:String(rate),end:String(prefixStop)});
  if(still)query.set('still','');
  if(testing&&params.get('headlandSky')==='0')query.set('headlandSky','0');
  if(testing&&params.get('lightPaths')==='0')query.set('lightPaths','0');
  if(low)query.set('q','low');
  if(scenic)query.set('view','scenery');
  const wantedView=scenic;
  const url=new URL('./coast-atlas/',location.href);
  if(!joinTable){
    joinTable=[107340,6];
    for(let d=107340;d<=109986;d+=6){
      const p=world.pose(d);
      joinTable.push(Math.round(p.x*1000),Math.round(p.y*1000),Math.round(p.w*1000));
    }
  }
  query.set('join',JSON.stringify(joinTable));url.search=query.toString();
  iframe.src=url.href;coastFrame=iframe;
  $('coast-layer').replaceChildren(iframe);$('coast-layer').hidden=false;$('stage-screen').hidden=true;
  const due=performance.now()+16000;
  while(!coastState()?.frame){
    if(coastJob!==ticket)return false;
    if(performance.now()>due)throw new Error('原版悬崖序段暂时不能载入');
    await new Promise(r=>setTimeout(r,32));
  }
  if(coastJob!==ticket)return false;
  const meter=iframe.contentDocument?.querySelector('output');
  if(meter)meter.style.visibility='hidden';
  if(wantedView!==scenic)relay('KeyV');
  if(paused&&!still)relay('Space');
  return true;
}
async function leaveCoast(){
  if(transitioning)return;
  transitioning=true;relay('Space');
  curtain(false,'驶入极光山口');
  await new Promise(r=>setTimeout(r,390));
  if(!transitioning)return;
  removeCoast();
  try{
    zone=world.locate(distance);game.dataset.scene=zone.id;draw(0,true);curtain(true);hud();publish();announce();
  }catch(err){
    ready=false;error=String(err?.message||err);curtain(false,'海岸长线暂时不能载入');console.error(err);publish();
  }
  transitioning=false;last=0;
}

const state={ready:false,loading:true,error:null,scene:null,zone:null,frame:0,distance:0,zoneDistance:0,realTravel:0,rate};
if(testing)window.road=state;
$('track').style.setProperty('--track-length',String(catalogue.length));
const choice=catalogue.map((z,i)=>{
  const chapter=document.createElement('button'), segment=document.createElement('button');
  chapter.type=segment.type='button';chapter.className='chapter-choice';segment.className='track-segment';
  const id=String(i+1).padStart(2,'0');
  chapter.innerHTML='<span class="n">'+id+'</span><span><b></b><small class="sub"></small></span><span class="arrow">›</span>';
  segment.innerHTML='<b>'+id+'</b>';
  chapter.querySelector('b').textContent=z.label;chapter.querySelector('.sub').textContent=z.subtitle;
  segment.setAttribute('aria-label',z.label);
  const select=()=>{if(ready)jump(i,0);};
  chapter.addEventListener('click',select);segment.addEventListener('click',select);
  $('chapters').append(chapter);$('track').append(segment);
  return {chapter,segment};
});
const has=code=>keys.has(code)||[...touch.values()].includes(code);
const n=(d,p=2)=>(d/1000).toFixed(p);
const markNumber=new Intl.NumberFormat('zh-CN',{minimumFractionDigits:0,maximumFractionDigits:3,useGrouping:false});
function stored(){
  if(testing)return null;
  try{
    const v=JSON.parse(localStorage.getItem(saveKey)||'null');
    return v&&Number.isFinite(v.distance)&&Number.isFinite(v.elapsed)?v:null;
  }catch{return null}
}
function save(){
  if(testing||!world||!ready)return;
  try{localStorage.setItem(saveKey,JSON.stringify({distance,elapsed,scenic,entryZone:zone?params.get('zone'):null}));}catch{}
}
function publish(){
  Object.assign(state,{ready,loading,error,scene:zone?.id??null,zone:zone?.id??null,chapter:(zone?.index??-1)+1,
    distance,zoneDistance:distance-(zone?.t0??0),realTravel:elapsed,length:zone?.length??ZONE_METRES,total:world?.total??catalogue.length*ZONE_METRES,
    s:distance,speed,offset,prefix:!!coastFrame,scenic,scenery:scenic,paused,complete,frame:frames,rate,low,pending:world?.pending??[],atlasGeometry:null,sharedAssets:null,mode:storageMode,
    ...(coastFrame?{chunks:0,chunkKeys:[],artLightPaths:coastState()?.artLightPaths??0,worldPosition:coastState()?.worldPosition??{x:world.pose(distance).x+offset,y:world.pose(distance).y,z:-distance},atlasGeometry:{coast:coastState()?.coast,ridge:coastState()?.road,remainingMetres:Math.max(0,prefixStop-distance)},sharedAssets:engine?.assets}:engine?.stats)});
}
function markers(z){
  const supplied=(z.landmarks??[]).map(x=>({km:Number.isFinite(x.km)?x.km:Number(x.at)*.001,title:x.title??x.label??'路标',approachKm:x.approachKm}));
  const list=[{km:0,title:z.label+'入口'},...supplied,{km:z.length/1000,title:z.label+'终点'}];
  return [...new Map(list.filter(a=>Number.isFinite(a.km)&&a.km>=0&&a.km<=z.length/1000).map(a=>[a.km,a])).values()].sort((a,b)=>a.km-b.km);
}
function nearMarkers(z,s,usingSelection=false){
  const actual=(s-z.t0)/1000;
  const anchored=usingSelection&&markerAnchor?.zone===z.id&&actual>=markerAnchor.approach-.005&&actual<=markerAnchor.km+.074;
  const k=anchored?markerAnchor.km:actual,list=markers(z);
  return [list.filter(x=>x.km<k-.08).at(-1),list.find(x=>x.km>k+.08)];
}
function refreshMarkers(){
  if(!zone)return;
  const spot=airSpots[zone.id],button=$('airspot');
  if(button.dataset.zone!==zone.id){
    button.dataset.zone=zone.id;
    button.hidden=!spot;
    if(spot){$('airspot-name').textContent=spot[1];button.setAttribute('aria-label','从'+spot[1]+'前开始骑行');}
  }
  const views=$('atlas-views');
  if(views.dataset.zone!==zone.id){
    views.dataset.zone=zone.id;
    const marks=atlasTours[zone.id]??[];
    views.hidden=marks.length===0;
    $('atlas-view-list').replaceChildren(...marks.map((mark,i)=>{
      const pick=document.createElement('button'),phase=document.createElement('span'),label=document.createElement('span'),km=document.createElement('span');
      pick.type='button';pick.className='atlas-view';pick.dataset.km=String(mark.km);pick.setAttribute('aria-label',mark.name+'，'+markNumber.format(mark.km)+' 公里');
      phase.className='atlas-view-phase';phase.textContent=mark.phase??['前段','中段','后段'][i];
      label.className='atlas-view-name';label.textContent=mark.name;label.title=mark.name;
      km.className='atlas-view-mile';km.textContent=markNumber.format(mark.km)+' km';
      pick.append(phase,label,km);
      const index=zone.index;pick.addEventListener('click',()=>{if(ready)void jump(index,mark.km);});
      return pick;
    }));
  }
  const [prev,next]=nearMarkers(zone,distance,true);
  for(const [id,mark,prefix] of [['prev-mark',prev,'‹'],['next-mark',next,'›']]){
    const el=$(id);
    el.disabled=!mark;
    el.textContent=mark?prefix+' '+mark.title+' · '+markNumber.format(mark.km)+' km':prefix+' 无路标';
    const km=mark?.km,leg=km>0&&km<zone.length/1000,
      approach=leg?Number.isFinite(mark.approachKm)?clamp(mark.approachKm,0,km):Math.max(0,km-.072):km;
    el.dataset.km=km??'';el.dataset.approach=approach??'';
    el.title=leg?'从路标前约 '+Math.round((km-approach)*1000)+' 米进入，保留驶近景物的角度':'';
  }
}
function hud(){
  if(!zone)return;
  $('speed').firstElementChild.textContent=Math.round(speed*3.6);
  $('chapter-distance').textContent=zone.label+' · '+n(distance-zone.t0)+' / '+n(zone.length,0)+' km';
  const next=nearMarkers(zone,distance)[1];
  $('next-chapter').textContent='实骑 '+n(elapsed,1)+' km'+(next?' · 路标 '+n(zone.t0+next.km*1000-distance,1)+' km':'');
  for(const [i,c] of choice.entries()){
    const z=world.zones[i],fraction=clamp((distance-z.t0)/z.length,0,1);
    c.chapter.setAttribute('aria-current',String(zone.index===i));
    c.segment.setAttribute('aria-current',String(zone.index===i));
    c.segment.style.setProperty('--progress',(100*fraction)+'%');
    c.segment.dataset.behind=String(zone.index>i);
  }
  $('route-tip').textContent=(storageMode==='preview'?'选点预览 · ':'')+'路线位置 '+n(distance,2)+' / '+n(world.total,0)+' km · 本机实骑 '+n(elapsed,2)+' km';
  refreshMarkers();
}
function showMenu(value){
  activeMenu=value;$('route').hidden=!value;
  $('route-toggle').setAttribute('aria-expanded',String(value));
  if(value&&zone){$('jump-km').value=n(distance-zone.t0,3);refreshMarkers();}
  if(complete)showPause();
}
function showView(){
  game.classList.toggle('quiet',scenic);$('scenic').setAttribute('aria-pressed',String(scenic));
  $('scenic').firstChild.textContent=scenic?'骑行 ':'风景 ';
}
function showPause(){
  $('pause').setAttribute('aria-pressed',String(paused));
  $('pause').firstChild.textContent=complete?'已抵达 ':paused?'继续 ':'暂停 ';
  $('pause').disabled=complete;
  $('pause-indicator').textContent='已暂停';
  $('pause-indicator').hidden=!paused||complete||params.has('clean');
  $('finish').hidden=!complete||activeMenu||params.has('clean');
  $('finish-miles').textContent='本机实骑 '+n(elapsed,2)+' km。选点跳转不计为实骑。';
}
function curtain(open,msg=''){
  $('curtain').classList.toggle('open',open);$('loading').classList.toggle('open',open);
  $('loading-text').textContent=msg;
}
function hideChapterCard(){
  $('chapter-card').classList.remove('active');
  $('waypoint-dismiss').hidden=true;
}
function announce(mark){
  clearTimeout(noteTimer);
  if(still||params.has('clean')||!zone)return;
  $('chapter-id').textContent=mark?'WAYPOINT / '+markNumber.format(mark.km)+' KM':'SECTION '+String(zone.index+1).padStart(2,'0')+' / '+(world?.zones.length??catalogue.length);
  $('chapter-title').textContent=mark?mark.title:zone.label;
  $('chapter-title').title=mark?mark.title:'';
  $('chapter-subtitle').textContent=mark?zone.label+' · 公路日志':zone.subtitle;
  const card=$('chapter-card');
  card.classList.toggle('waypoint',!!mark);
  $('waypoint-dismiss').hidden=!mark;
  card.classList.add('active');
  noteTimer=setTimeout(hideChapterCard,mark?2650:3250);
}
function approach(){
  if(!zone||!zone.landmarks?.length||still)return;
  const v=(distance-zone.t0)/1000;
  const mark=markers(zone).find(x=>x.km>0&&x.km<zone.length/1000&&x.km-v<=.092&&x.km-v>-.11);
  if(!mark)return;
  const handle=zone.id+':'+mark.km;
  if(handle===lastLandmark)return;
  lastLandmark=handle;announce(mark);
}
function draw(dt,full=false){
  engine.draw({distance,time,dt,speed,offset,steer,scenic,full,entryLook});
  frames++;
}
async function jump(i,km,quiet=false,anchorKm=null){
  if(!world||!engine||!world.zones[i])return false;
  const next=world.zones[i];
  entryLook=next.id;
  distance=clamp(next.t0+clamp(Number(km)||0,0,next.length/1000)*1000,0,world.total);
  zone=world.locate(distance);markerAnchor=Number.isFinite(anchorKm)?{zone:zone.id,km:anchorKm,approach:km}:null;
  showMenu(false);transitioning=false;lastLandmark='';
  game.dataset.scene=zone.id;
  time=distance/21;steer=0;offset=0;speed=21;last=0;
  complete=distance>=world.total;paused=complete;showPause();
  if(inPrefix(distance)){
    try{
      if(!coastFrame||!still){loading=true;curtain(false,'返回白浪山脊');}
      if(!await mountCoast(distance))return false;
      loading=false;curtain(true);frames++;
    }catch(err){error=String(err?.message||err);ready=false;loading=false;publish();console.error(err);return false;}
  }else{
    if(coastFrame)removeCoast();
    loading=false;draw(0,true);curtain(true);
  }
  hud();publish();save();
  if(!quiet)announce();
  return distance;
}
if(testing){
  window.seekRoad=d=>{
    if(!ready)return false;
    const wanted=clamp(Number(d)||0,0,world.total),z=world.locate(wanted);
    return jump(z.index,(wanted-z.t0)/1000,true);
  };
  window.seekZone=(id,km)=>{
    const i=world?.zones.findIndex(a=>a.id===id)??-1;
    return i<0?false:jump(i,km,true);
  };
}
function togglePause(){
  if(!ready||complete)return;
  paused=!paused;last=0;if(coastFrame&&!still&&!transitioning)relay('Space');showPause();publish();save();
}
function toggleView(){
  scenic=!scenic;showView();
  if(coastFrame){relay('KeyV');if(still&&coastState())coastFrame.contentWindow.seekRoad(distance);}
  else if(ready&&(paused||still))draw(0);
  publish();save();
}
$('route-toggle').addEventListener('click',()=>showMenu(!activeMenu));
$('pause').addEventListener('click',togglePause);$('scenic').addEventListener('click',toggleView);
$('waypoint-dismiss').addEventListener('click',()=>{clearTimeout(noteTimer);hideChapterCard();});
$('airspot').addEventListener('click',()=>{
  const spot=zone&&airSpots[zone.id];
  if(ready&&spot)void jump(zone.index,spot[0]);
});
$('jump').addEventListener('click',()=>{if(ready)jump(zone.index,$('jump-km').value);});
$('jump-km').addEventListener('keydown',e=>{if(e.code==='Enter'&&ready)jump(zone.index,$('jump-km').value);});
for(const id of ['prev-mark','next-mark'])$(id).addEventListener('click',()=>{
  if(!ready||$(id).dataset.km==='')return;
  const km=Number($(id).dataset.km),approach=Number($(id).dataset.approach);
  void jump(zone.index,approach,false,km);
});
$('restart').addEventListener('click',()=>{if(ready)void jump(0,0);});
$('finish-map').addEventListener('click',()=>showMenu(true));
$('share-position').addEventListener('click',async()=>{
  if(!ready)return;
  const el=$('share-position'),link=new URL(location.pathname,location.origin);
  link.searchParams.set('zone',zone.id);link.searchParams.set('km',n(distance-zone.t0,3));
  try{await navigator.clipboard.writeText(link.href);el.textContent='位置已复制';}
  catch{
    $('jump-km').value=n(distance-zone.t0,3);$('jump-km').select();el.textContent='公里数已选中';
  }
  setTimeout(()=>el.textContent='复制当前位置',1800);
});
$('reset').addEventListener('click',()=>{
  if(!ready||testing)return;
  if(!armed){
    armed=true;$('reset').textContent='确认清空本模式实骑';
    resetTimer=setTimeout(()=>{armed=false;$('reset').textContent=storageMode==='preview'?'清空预览进度':'清空本机进度';},5600);return;
  }
  clearTimeout(resetTimer);armed=false;elapsed=0;
  $('reset').textContent=storageMode==='preview'?'清空预览进度':'清空本机进度';jump(0,0);
});
window.addEventListener('resize',()=>{engine?.resize();if(ready&&!coastFrame&&(paused||still))draw(0);});
window.addEventListener('pagehide',save);
document.addEventListener('visibilitychange',()=>{last=0;keys.clear();touch.clear();if(document.hidden)save();});
window.addEventListener('blur',()=>{keys.clear();touch.clear();last=0;});
window.addEventListener('keydown',e=>{
  if(e.metaKey||e.altKey||e.ctrlKey)return;
  if(e.code==='Escape'){e.preventDefault();if(!e.repeat)showMenu(!activeMenu);return;}
  if(e.target instanceof HTMLInputElement)return;
  const longKeys={Minus:11,Equal:12,BracketLeft:13,BracketRight:14,Backslash:15};
  const section=e.code.startsWith('Digit')?(+e.code.slice(-1)||10):(longKeys[e.code]??0);
  if(section){e.preventDefault();if(!e.repeat&&ready)jump(section-1,0);return;}
  if(e.code==='Space'&&e.target instanceof HTMLButtonElement)return;
  if(e.code==='Space'||e.code==='KeyV'){
    e.preventDefault();if(!e.repeat)(e.code==='Space'?togglePause:toggleView)();return;
  }
  if(/^(?:Arrow(?:Left|Right|Up|Down)|Key[ADWS])$/.test(e.code)){e.preventDefault();keys.add(e.code);}
});
window.addEventListener('keyup',e=>keys.delete(e.code));
for(const el of document.querySelectorAll('#drive-controls button')){
  el.addEventListener('pointerdown',e=>{e.preventDefault();el.setPointerCapture(e.pointerId);touch.set(e.pointerId,el.dataset.key);});
  for(const type of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(type,e=>touch.delete(e.pointerId));
}
game.addEventListener('pointerdown',e=>{
  if(activeMenu&&!$('route').contains(e.target)&&!$('route-toggle').contains(e.target))showMenu(false);
});
function frame(now){
  requestAnimationFrame(frame);
  if(!ready||loading||transitioning||paused||still||document.hidden){last=0;return;}
  const dt=last?Math.min((now-last)*.001,.08):0;
  last=now;
  if(coastFrame){
    const live=coastState();
    if(!live)return;
    coastInput();
    const newD=live.distance;
    offset=live.offset;speed=live.speed;
    if(Number.isFinite(live.arcTravel)){elapsed+=Math.max(0,live.arcTravel-coastArcSeen);coastArcSeen=live.arcTravel;}
    distance=newD;time=newD/21;frames++;
    if(frames%8===0){hud();approach();}publish();
    if(newD>=prefixStop)void leaveCoast();
    if(now-lastStore>14000){lastStore=now;save();}
    return;
  }
  const demand=has('ArrowDown')||has('KeyS')?8:has('ArrowUp')||has('KeyW')?34:21;
  const steering=Number(has('ArrowRight')||has('KeyD'))-Number(has('ArrowLeft')||has('KeyA'));
  speed+=(demand-speed)*(1-Math.exp(-2.05*dt));
  steer+=(steering-steer)*(1-Math.exp(-7*dt));
  const prev=world.pose(distance),oldOffset=offset,ds=world.nominalStep(distance,speed,dt*rate);
  const along=Math.min(world.total,distance+ds),here=world.pose(along);
  const safe=here.w-.51;
  offset=clamp(offset+steer*dt*(1.27+.044*speed),-safe,safe);
  elapsed+=Math.hypot(along-distance,here.x+offset-prev.x-oldOffset,here.y-prev.y);
  distance=along;time+=dt*rate;
  const next=world.locate(distance);
  if(next!==zone){entryLook=null;zone=next;game.dataset.scene=zone.id;announce();save();}
  try{draw(dt);}
  catch(err){ready=false;error=String(err?.message||err);curtain(false,'路段暂时无法载入');console.error(err);publish();return;}
  if(distance>=world.total){complete=true;paused=true;showPause();save();}
  if(frames%8===0){hud();approach();}
  publish();
  if(!since)since=now;measure++;
  if(now-since>2900){
    const fps=1000*measure/(now-since);
    since=now;measure=0;
    if(rate===1&&fps<31&&quality>.66){quality=Math.max(.65,quality-.11);engine.quality(quality);}
    else if(rate===1&&fps>57&&quality<1){quality=Math.min(1,quality+.02);engine.quality(quality);}
  }
  if(now-lastStore>14000){lastStore=now;save();}
}
async function boot(){
  game.classList.toggle('clean',params.has('clean'));
  if(storageMode==='preview')$('reset').textContent='清空预览进度';
  try{
    const [layout,photoField,craft,pod]=await Promise.all([loadWorld(),loadPhotoField(THREE),testing&&params.get('craft')==='off'?null:loadShorelineCraft(THREE),testing&&params.get('future')==='off'?null:loadOrbitalPod(THREE)]);world=layout;
    const prior=stored(),direct=world.zones.find(z=>z.id===params.get('zone'));
    const resumePreview=direct&&!params.has('km')&&prior?.entryZone===direct.id;
    distance=direct&&!resumePreview?direct.t0+1000*clamp(Number(params.get('km'))||0,0,direct.length/1000):
      clamp(prior?.distance??0,0,world.total);
    elapsed=Math.max(0,prior?.elapsed??0);
    if(!params.has('view'))scenic=!!prior?.scenic;
    if(testing&&params.has('d'))distance=clamp(Number(params.get('d'))||0,0,world.total);
    zone=world.locate(distance);entryLook=direct===zone?zone.id:null;game.dataset.scene=zone.id;
    complete=distance>=world.total;paused=complete;
    await new Promise(resolve=>requestAnimationFrame(resolve));
    const prewarm=!testing||params.get('prefetch')!=='off';
    const gpuPrograms=!testing||params.get('gpuWarm')!=='off';
    const artSky=!testing||params.get('artSky')!=='old';
    const lightPaths=!testing||params.get('lightPaths')!=='off';
    engine=makeStream($('stage-screen'),world,low,testing,prewarm,gpuPrograms,artSky,lightPaths,photoField,!testing||params.get('atlasPbr')!=='off',
      !testing||params.get('scenicLens')!=='off',testing&&params.get('scenicDepth')==='1'?'metric':(!testing||params.get('scenicContact')!=='off'),
      !testing||params.get('impact')!=='off',craft,pod);
    time=distance/21;
    if(inPrefix(distance)){if(!await mountCoast(distance))return;frames++;}
    else draw(0,true);
    for(const [i,x] of choice.entries()){
      const zone=world.zones[i];
      x.chapter.querySelector('b').textContent=zone.label;
      x.chapter.querySelector('.sub').textContent=zone.subtitle;
    }
    loading=false;ready=true;showView();showPause();hud();publish();
    requestAnimationFrame(()=>{curtain(true);announce();});
    requestAnimationFrame(frame);
  }catch(err){
    loading=false;ready=false;error=String(err?.message||err);publish();curtain(false,'地图尚未载入');console.error(err);
  }
}
boot();
