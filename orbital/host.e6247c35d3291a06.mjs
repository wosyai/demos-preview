import {bindMenuCSS,bindBrowserEffects,createContactInk,bindDriftPolicy,createDriftProjection,targetSurface,pickFragment,bindEquipment,equipmentPicker,createControlInkTransport,createHologramControls,createVisorBoot,bindVisorText,createVisorInstrument,earthDetail,bindRelayParts,bindApolloHandPolicy,bindAvatarRig,loadApolloBody,loadProceduralSuit,initApple,initWosyWall,supportsWosyWall,HTML_IN_CANVAS_ERROR,bindPlaquePolicy,initializeNativePrograms} from "./browser-boundary.a66fd76c87520561.mjs";
import {readShader,composeShader,interactionSurfaceMix,bindShader,bindAudio,bindSwitch,createSuitAudio,bindPointerIntent,createPointerContacts,waitForSuit,bindSceneRenderPolicy,createFlightTraceTransport,requireCleanGpu,nativeWasi,createHologramLayout,bindSpacecraftArt,bindTurnedMesh} from "./browser-boundary.a66fd76c87520561.mjs";
let glsl3,glsl4,glsl5,glsl8,glsl9,glsl10,glsl12,glslSky;
let view,skinVertex,depthFS,sunCompare,svs,skyCopyFS;
async function initializeStationPrograms(){
 [view,skinVertex,glsl3,glsl4,glsl5,depthFS,sunCompare,glsl8,glsl9,glsl10,svs,glsl12,skyCopyFS,glslSky]=await Promise.all([
 readShader(new URL("./host-view-1.a8973b231b09de99.glsl",import.meta.url)),
 readShader(new URL("./host-skinVertex-2.4eeb26a9a3dc95e1.glsl",import.meta.url)),
 readShader(new URL("./host-vs-3.85cb9ddec0629b7a.glsl",import.meta.url)),
 readShader(new URL("./host-sunShader-4.2a6ce1dad86cd2f0.glsl",import.meta.url)),
 readShader(new URL("./host-depthVS-5.10eb9140dae5a4d5.glsl",import.meta.url)),
 readShader(new URL("./host-depthFS-6.d5095e9dad4dae9e.glsl",import.meta.url)),
 readShader(new URL("./host-sunCompare-7.4b3bb9e497ef5722.glsl",import.meta.url)),
 readShader(new URL("./host-earthLightingShader-8.c982e152ad5fd3c9.glsl",import.meta.url)),
 readShader(new URL("./host-exteriorMaterial-9.2bcaee418e15fd0f.glsl",import.meta.url)),
 readShader(new URL("./host-fs-10.bf70f5d9e10753bb.glsl",import.meta.url)),
 readShader(new URL("./host-svs-11.90ed433dbe2004b7.glsl",import.meta.url)),
 readShader(new URL("./host-sfs-12.7c9ecb197f4db574.glsl",import.meta.url)),
 readShader(new URL("./host-skyCopyFS-13.7d7d2bfc85eb80b6.glsl",import.meta.url)),
 readShader(new URL("./exterior-sky-airglow-exteriorSky-1.f979d6dbe1620ac9.glsl",import.meta.url))
]);
}

let wosyWall=null,apple=null,appleElapsed=0,appleRadius=0;
let flightHud;
let avatarRig,rigRow;
const $ = id => document.getElementById(id);
const canvas = $("view");
const main = canvas.parentElement;
const options=new URLSearchParams(location.search);
const openingReceipt=Object.getOwnPropertyDescriptor(globalThis,"orbitalOpeningReceipt");
const openingMode=openingReceipt?.value;
const openingResourceReceipt=Object.getOwnPropertyDescriptor(globalThis,"orbitalOpeningResource");
const openingResource=openingResourceReceipt?.value;
const openingAssetReceipt=Object.getOwnPropertyDescriptor(globalThis,"orbitalOpeningAssetMask");
const openingAssets=openingAssetReceipt?.value;
const openingFault=Object.getOwnPropertyDescriptor(globalThis,"orbitalOpeningFault");
const embeddedOpeningFailure=openingFault?.value;
if(openingReceipt?.writable!==false||openingReceipt.configurable!==false||
   openingResourceReceipt?.writable!==false||openingResourceReceipt.configurable!==false||
   !(Object.is(openingResource,0)||openingResource===1)||
   openingAssetReceipt?.writable!==false||openingAssetReceipt.configurable!==false||!Number.isInteger(openingAssets)||openingAssets<0||
   !(Object.is(openingMode,0)||openingMode===1)||openingFault?.writable!==false||
   openingFault.configurable!==false||typeof embeddedOpeningFailure!=="function"){
 const error=openingContractError("The WOSY opening selector did not provide a valid route.");
 publishOpeningError(error,"opening-selector");
 throw error;
}
const wosyHome=openingMode===1;
let openingDebug,nativeQuality,wantsApollo,upgradedSky,upgradedPractical,stationFinish;
function publishEntry(phase,reason){
 const kind="wosy.orbital.entry.v1";
 if(window.parent!==window)window.parent.postMessage({kind,phase,...(reason?{reason}:{})},location.origin);
 window.dispatchEvent(new CustomEvent(kind,{detail:phase}));
}
function openingContractError(message,cause){
 const error=Error(message+" Reload the packaged game.",{cause});
 error.name="OpeningContractError";
 return error;
}
function publishOpeningError(error,reason){
 const message=String(error?.message??error);
 $("error").textContent=message;
 $("wosy-opening-status").textContent=message;
 document.documentElement.dataset.wosyOpening="error";
 publishEntry("error",reason);
}
let wallView=null;
const plaqueLink=$("wosy-plaque-link"),plaqueSummary=$("wosy-plaque-summary"),plaqueStart=$("wosy-start-action");
const plaqueControls=$("wosy-controls-action");
const plaqueActions={link:plaqueLink,start:plaqueStart,controls:plaqueControls};
let plaquePolicy=null,describePlaque=null;
const bootAnnouncement=$("wosy-boot-announcement");
let bootRenderer=null,bootFrame=null,bootInk=1;
let driftPolicy=null;
const contactRows=[];
let contactInk=null,cartridgeArt=null,turnedMesh=null;
function clearDriftProjection(){driftPolicy?.clear();}
let startup,flightSession=null;
let openingFailureModel=embeddedOpeningFailure;
function activity(command){
 const effect=startup?.flight_activity(command)??0;active=!!(effect&1);return effect&2;
}
function openingFailureReceipt(operation,error){
 const contractFailed=Number(error?.name==="OpeningContractError");
 return openingFailureModel(operation,openingMode,contractFailed,0,0);
}
function applyOpeningFailure(effect,error,reason){
 const message=String(error?.message??error);
 if(effect&1)$("error").textContent=message;
 if(effect&2)setOpeningFailure(message);
 if(effect&4)publishEntry("error","opening-selector");
 if(effect&8)publishEntry("error","opening-load");
 if(effect&16)publishEntry("error",reason);
}
function reportOpeningFailure(reason){applyOpeningFailure(openingFailureReceipt(1),undefined,reason);}
let requiredAssetFailure=null;
const flightFailed=()=>Boolean(startup?.flight_activity(6));
function failRequiredAsset(asset,cause){
 if(!(startup.flight_activity(5)&4))return;
 requiredAssetFailure=Error(timingTrace.text(()=>startup.flight_required_asset_copy(asset)),{cause});
 const count=startup.flight_fatal_step(-1,wosyHome);
 for(let slot=0;slot<count;slot++){
  switch(startup.flight_fatal_step(slot,wosyHome)){
   case 1:activity(3);break;
   case 2:relayAudio.setActive(false);break;
   case 3:releaseDesktopLook();break;
   case 4:engine?.interface_command(2);break;
   case 5:pauseDialog.close();break;
   case 6:$("launch-settings").append(qualityLabel);break;
   case 7:$("intro").hidden=false;break;
   case 8:$("error").textContent=requiredAssetFailure.message;break;
   case 9:for(const id of ["start","training","reentry"])$(id).disabled=true;break;
   case 10:setOpeningFailure(requiredAssetFailure.message);break;
   case 11:reportOpeningFailure();break;
   case 12:console.error(requiredAssetFailure);break;
  }
 }
}
function uploadRequiredAsset(asset,upload){
 if(flightFailed())return;
 try{
  requireCleanGpu(gl);
  const publish=upload();
  requireCleanGpu(gl);
  publish?.();
 }catch(cause){failRequiredAsset(asset,cause);}
}
function watchRequiredImage(image,asset,upload){
 image.onload=()=>uploadRequiredAsset(asset,()=>upload(image));
 image.onerror=error=>failRequiredAsset(asset,error);
}
const phase=()=>flightSession?.(0,0,0,0)??0;
const phaseName=()=>menuString("flight_dom_copy",2+phase()).text;
const canPlay=()=>Boolean(startup?.flight_activity(7));
const menuPaused=()=>Boolean(engine?.interface_command(0));
const flightInputLive=()=>Boolean(startup?.flight_input_live());
function reflectPhase(){
 main.dataset.wosySession=phaseName();invalidate();
}
function flightLifecycle(event,slot=0,nativeEvent){
 startup?.flight_lifecycle(event,slot,Number(Boolean(nativeEvent?.isTrusted)),
  Number(nativeEvent?.pointerType==="touch"),Number(finePointer.matches));
}
for(const [kind,button] of Object.entries(plaqueActions)){
 for(const type of ["focus","blur","pointerenter","pointerleave"])button.addEventListener(type,()=>invalidate());
 let grace=0;
 const slot=Object.keys(plaqueActions).indexOf(kind);
 const dispatch=(op,event)=>plaquePolicy?.wasm.plaque_dispatch(op,slot,event?.pointerId??0,
  !!event?.isPrimary,pointerContacts.touchCount(),event?.pointerType==="touch",
  active,phase(),event?.detail??0,event?.clientX??0,event?.clientY??0)??0;
 function release(){clearTimeout(grace);grace=0;dispatch(5);}
 button.addEventListener("pointerdown",event=>{
  if(flightFailed())return;
  release();dispatch(0,event);
 });
 window.addEventListener("pointermove",event=>{if(dispatch(1,event)===2)release();},true);
 window.addEventListener("pointercancel",event=>{if(dispatch(2,event)===2)release();},true);
 window.addEventListener("pointerup",event=>{
  const delay=dispatch(3,event);
  if(delay)grace=setTimeout(release,delay);
 },true);
 button.addEventListener("click",event=>{
  if(flightFailed()){event.preventDefault();release();return;}
  const receipt=dispatch(4,event),action=receipt&15;
  if(!action)event.preventDefault();
  else if(action===2){soundSwitch.activate(event);flightLifecycle(9,receipt,event);}
  else if(action===3){describePlaque?.();invalidate();}
  release();dispatch(6);
 });
}
const openingStatus=$("wosy-opening-status");
function setOpeningFailure(message){
 openingStatus.textContent=message;
 document.documentElement.dataset.wosyOpening="error";
}
function clearOpening(){
 if(wosyHome)delete document.documentElement.dataset.wosyOpening;
}
const gl = canvas.getContext("webgl2", {alpha:false, antialias:false, preserveDrawingBuffer:false});
canvas.addEventListener("webglcontextlost",()=>spacecraftArt?.invalidateRoom());
const hardDimensions=gl?gl.getParameter(gl.MAX_VIEWPORT_DIMS):[1,1];
const textureLimit=gl?gl.getParameter(gl.MAX_TEXTURE_SIZE):1;
const framebufferLimit=gl?gl.getParameter(gl.MAX_RENDERBUFFER_SIZE):1;
const rendererInfo=gl?.getExtension("WEBGL_debug_renderer_info");
const rendererLabel=rendererInfo?String(gl.getParameter(rendererInfo.UNMASKED_RENDERER_WEBGL)):"";
let rasterSoftware,detailHardware;
// An infinite far plane preserves the physical station silhouette as it shrinks.
const viewLanes=new Float64Array(4),viewOptics=viewLanes.subarray(0,2),viewClip=viewLanes.subarray(2);
const vs = material=>bindShader(glsl3,{material},{view,skinVertex});
// Wosy's one Sun drives the station, fitted suit, depth pass and sky.
let orbitalSun, skyArt,materialArt,anchorInput;
const sunShader = sky=>bindShader(glsl4,{sky});
const depthVS=sun=>composeShader(glsl5,sun,skinVertex);
const earthLightingShader=material=>bindShader(glsl8,{material});
const exteriorMaterial=(sun,material)=>
 bindShader(glsl9,{material},{sun,sunCompare,earthLighting:earthLightingShader(material)});
const fs = (sun,material)=>composeShader(glsl10,view,exteriorMaterial(sun,material),targetSurface,interactionSurfaceMix);
const sfs=(sun,sky)=>composeShader(glsl12,view,sun,bindShader(glslSky,{sky}));
// Reproject the static planet only when the helmet turns or the canvas
// changes size. Most thrust frames keep the same view direction.
function program(a,b) {
 const p=gl.createProgram();
 for(const [type,source] of [[gl.VERTEX_SHADER,a],[gl.FRAGMENT_SHADER,b]]) {
  const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);
  if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
  gl.attachShader(p,s);gl.deleteShader(s);
 }
 gl.linkProgram(p);
 if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
 return {p, equipmentId:gl.getUniformLocation(p,"equipmentId"), equipmentRailCue:gl.getUniformLocation(p,"equipmentRailCue"), equipmentSurfaceEpsilon:gl.getUniformLocation(p,"equipmentSurfaceEpsilon"), equipmentSurfaceTags:gl.getUniformLocation(p,"equipmentSurfaceTags"), equipmentLow:gl.getUniformLocation(p,"equipmentLow"), equipmentHigh:gl.getUniformLocation(p,"equipmentHigh"), depthClip:gl.getUniformLocation(p,"depthClip"), eye:gl.getUniformLocation(p,"eye"), basis:gl.getUniformLocation(p,"basis"), optics:gl.getUniformLocation(p,"optics"), roll:gl.getUniformLocation(p,"roll"), eva:gl.getUniformLocation(p,"eva"), photo:gl.getUniformLocation(p,"photo"), earth:gl.getUniformLocation(p,"earthMap"),starMap:gl.getUniformLocation(p,"starMap"),anchorMap:gl.getUniformLocation(p,"anchorMap"),starReady:gl.getUniformLocation(p,"starReady"),moonMap:gl.getUniformLocation(p,"moonMap"),moonReady:gl.getUniformLocation(p,"moonReady"),upgradedSky:gl.getUniformLocation(p,"upgradedSky"),orbitCenter:gl.getUniformLocation(p,"orbitCenter"),earthAngle:gl.getUniformLocation(p,"earthAngle"), backdrop:gl.getUniformLocation(p,"backdrop"), sunMap:gl.getUniformLocation(p,"sunMap"),armPose:gl.getUniformLocation(p,"armPose"),armSurfaceReady:gl.getUniformLocation(p,"armSurfaceReady"),panelStampReady:gl.getUniformLocation(p,"panelStampReady"),pressureStampReady:gl.getUniformLocation(p,"pressureStampReady"),fasciaStampReady:gl.getUniformLocation(p,"fasciaStampReady"), hullCoatReady:gl.getUniformLocation(p,"hullCoatReady"), stationFinish:gl.getUniformLocation(p,"stationFinish"), rackLightMask:gl.getUniformLocation(p,"rackLightMask"),surfaceTile:gl.getUniformLocation(p,"surfaceTile"), routeLens:gl.getUniformLocation(p,"routeLens"),cargoReady:gl.getUniformLocation(p,"cargoReady"), routeReach:gl.getUniformLocation(p,"routeReach"), detailedShadow:gl.getUniformLocation(p,"detailedShadow"),lightingUpgrade:gl.getUniformLocation(p,"lightingUpgrade"),practicalLighting:gl.getUniformLocation(p,"practicalLighting"),earthLighting:gl.getUniformLocation(p,"earthLighting"),gripContact:gl.getUniformLocation(p,"gripContact"),gripRadius:gl.getUniformLocation(p,"gripRadius")};
}
const coarseShadow=matchMedia("(pointer:coarse)").matches;
const maxShadow=gl?gl.getParameter(gl.MAX_TEXTURE_SIZE):1024;
let shadowSize=0, detailed=false;
function configureShadow(){
 const profile=engine.quality_shadow(Number(nativeQuality),Number(detailHardware),Number(coarseShadow),maxShadow);
 const desired=profile>>>1,chooseDetail=Boolean(profile&1);
 if(!sceneRender.shadow(0,profile))return;
 const oldTexture=shadowTexture, oldFbo=shadowFbo;
 [shadowTexture,shadowFbo]=shadowBuffer(desired);
 if(oldTexture)gl.deleteTexture(oldTexture);
 if(oldFbo)gl.deleteFramebuffer(oldFbo);
 shadowSize=desired;detailed=chooseDetail;sceneRender.shadow(1,profile);
}
let visual=null,tileRow=null,entryMesh=null,entrySample=null,renderPlan=null,hudRow=null;
const invalidate=(event=1)=>sceneRender?.epoch(event);
let scene,space,skyCopy,depth,shadowFbo,shadowTexture,earthTexture,starTexture,starAnchors,moonTexture,surfaceTexture,engine,active=false, frame=null;
let apolloBody=null,apolloModelActive=false, spacecraftArt=null;
// Wosy frame: [0..4] eye/aim, [5..7] velocity, [8..20] mission/contact;
// [21..22] body aim, [23..25] applied acceleration, [26] contact,
// [27] pre-grip speed², [28..32] altitude/entry/time/fuel/scenario,
// [33..36] translational and rotational controller commands, [37] simulated orbital seconds.
const stickNodes=[$("move-stick"),$("elevation-stick")];
let lastPickCamera=null,pickEquipment=null,pickFrame=null;
function invalidatePresentedPick(){if(sceneRender?.frame(2))invalidate();lastPickCamera=null;pickFrame=null;}
const equipmentRow=new Float32Array(15);
function borrow(Type){
 let row;
 return (p,n)=>{const b=engine.memory.buffer;return row?.buffer===b&&row.byteOffset===p&&row.length===n?row:row=new Type(b,p,n);};
}
function pickSlot(){
 const f=n=>new Float32Array(n),d=n=>new Float64Array(n);
 const q={eye:f(3),basis:f(4),optics:f(2),roll:f(2),pose:d(38),suitPose:d(38),depthClip:d(2),equipment:f(15),earth:d(4),
  camera:{eye:d(3)},rect:{},options:{}};
 q.drawOccluder=p=>q.body.draw(q.suitPose,q.options);
 return q;
}
const pickSlots=[null,pickSlot(),pickSlot()],pickNdc=new Float64Array(2);
const frameBorrow=borrow(Float32Array),visualBorrow=borrow(Float64Array),hudBorrow=borrow(Float64Array);
const frameRow=new Float32Array(38),visualRow=new Float64Array(64),ownedHud=new Float64Array(23);
const renderPose=visualRow.subarray(0,38),renderEye=visualRow.subarray(38,41),renderOptics=visualRow.subarray(44,46),renderRoll=visualRow.subarray(46,48),renderCenter=visualRow.subarray(49,53),renderBasis=visualRow.subarray(54,58);
const equipmentSource=ownedHud.subarray(0,15);
function batch() {
 const vao=gl.createVertexArray(), buffer=gl.createBuffer();
 gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
 for(const [i,n,offset] of [[0,3,0],[1,3,12],[2,2,24]]) {gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,32,offset);}
 return {vao,buffer,num:0};
}
// The same committed indexed batch is read by the Sun shadow and color passes.
function uploadIndexed(...args){
 uploadRequiredAsset(0,()=>uploadIndexedBatch(...args));
}
function uploadIndexedBatch(p,n,e,ne,kind,base,start){
 const header=sceneRender.uploadHeader(n,ne,kind,base,start);
 if(!header)throw Error("Invalid Wosy indexed mesh");
 if(header<0)throw Error("Invalid full indexed batch");
 let vertices=new Float32Array(engine.memory.buffer,p,n),elements=new Uint16Array(engine.memory.buffer,e,ne);
 const motionFields=[0,1,2].map(lane=>sceneRender.uploadMotion(kind,lane));
 const motionPresent=+motionFields.every(field=>field>=0);
 const nativeMotion=motionFields.map(field=>field<0?0:engine.scenery_motion(field));
 const receipt=(lane,bufferReady=0)=>sceneRender.uploadReceipt(n,ne,kind,base,start,bufferReady,lane,motionPresent,...nativeMotion);
 const slot=receipt(1),id=receipt(2);
 const batch=[room,hull,hatchMesh,networkHull][slot];
 const transfer=receipt(0,+Boolean(batch.indices));
 if(!transfer)throw Error("Unmatched Wosy actuator slice");
 let artRanges;
 if(receipt(5)){
  const art=spacecraftArt.assemble(vertices,elements);
  vertices=art.vertices;elements=art.elements;n=vertices.length;ne=elements.length;
  artRanges=art.ranges;
 }
 const captures=[
  ()=>{},()=>spacecraftArt.captureRoom(vertices,elements),
  ()=>spacecraftArt.captureHull(vertices,elements),
  ()=>spacecraftArt.captureRoomSlice(id,base,start,vertices,elements)
 ];
 gl.bindVertexArray(batch.vao);gl.bindBuffer(gl.ARRAY_BUFFER,batch.buffer);
 const transferNative=[null,()=>{
  gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.STATIC_DRAW);
  batch.indices??=gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,batch.indices);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,elements,gl.STATIC_DRAW);
  return ()=>{
   captures[receipt(4)]();
   sceneRender.uploadCommit(kind,n,ne);
   batch.num=receipt(3);
   if(receipt(5))batch.art=artRanges;
   invalidate(4);
  };
 },()=>{
  gl.bufferSubData(gl.ARRAY_BUFFER,sceneRender.uploadOffset(0,base),vertices);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,batch.indices);
  gl.bufferSubData(gl.ELEMENT_ARRAY_BUFFER,sceneRender.uploadOffset(1,start),elements);
  return ()=>{captures[receipt(4)]();invalidate(4);};
 }];
 return transferNative[transfer]();
}
function meshes(program,eva,hullCamera=null,stationView=false){
 // The body uses an integer joint default in generic slot 3. Station
 // VAOs disable that slot, but their shared float shader still reads it.
 gl.vertexAttrib4f(3,0,0,0,1);
 gl.uniform4f(program.armPose,0,0,0,-1);
 gl.bindVertexArray(room.vao);
 const cameraPresent=Boolean(hullCamera);
 const roomDraw=sceneRender.stationDraw(0,Boolean(room.indices),0,cameraPresent,
  cameraPresent?spacecraftArt.roomVisible(stationView,hullCamera):0);
 if(roomDraw===2)gl.drawElements(gl.TRIANGLES,room.num,gl.UNSIGNED_SHORT,0);
 if(roomDraw===1)gl.drawArrays(gl.TRIANGLES,0,room.num);
 const hasHull=sceneRender.stationDraw(1,0,Boolean(hull.num),cameraPresent,
  cameraPresent?spacecraftArt.hullVisible(hullCamera):0);
 const mask=sceneRender.mesh(eva,hasHull,!!hatchMesh.num,!!networkHull.num,Boolean(hullCamera&&networkHull.art),1,0);
 if(mask&1){gl.bindVertexArray(hull.vao);gl.drawElements(gl.TRIANGLES,hull.num,gl.UNSIGNED_SHORT,0);}
 if(mask&2){gl.bindVertexArray(hatchMesh.vao);gl.drawElements(gl.TRIANGLES,hatchMesh.num,gl.UNSIGNED_SHORT,0);}
 if(mask&12){
  gl.bindVertexArray(networkHull.vao);
  if(mask&4){
   for(const p of spacecraftArt.visible(networkHull.art,hullCamera))
    gl.drawElements(gl.TRIANGLES,p.count,gl.UNSIGNED_SHORT,sceneRender.uploadOffset(1,p.start));
  }else gl.drawElements(gl.TRIANGLES,networkHull.num,gl.UNSIGNED_SHORT,0);
 }
}
let skyFbo,skyTexture,sceneRender,nativeEffects;
let fineEarth;
function bindOrbit(frame,photos){
 fineEarth.bind();
 gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,earthTexture);gl.uniform1i(space.earth,1);gl.uniform1i(space.photo,photos&1);
 gl.activeTexture(gl.TEXTURE7);gl.bindTexture(gl.TEXTURE_2D,starTexture);gl.uniform1i(space.starMap,7);gl.uniform1i(space.starReady,photos>>1&1);
 gl.activeTexture(gl.TEXTURE10);gl.bindTexture(gl.TEXTURE_2D,starAnchors);gl.uniform1i(space.anchorMap,10);
 gl.activeTexture(gl.TEXTURE9);gl.bindTexture(gl.TEXTURE_2D,moonTexture);gl.uniform1i(space.moonMap,9);gl.uniform1i(space.moonReady,photos>>2&1);
 gl.uniform1i(space.upgradedSky,Number(upgradedSky));gl.uniform1f(space.earthAngle,frame.spin);gl.uniform4fv(space.orbitCenter,frame.center);
}
function bakeBackdrop(bind,w,h,orbit,photos){
 const plan=sceneRender.sky(engine.sky_plan(w,h,Number(upgradedSky),photos&1,photos>>1&1,photos>>2&1,sceneRender.epoch(2)),w,h);
 if(plan<2)return plan===1;
 gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,skyTexture);
 if(plan===3)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
 gl.bindFramebuffer(gl.FRAMEBUFFER,skyFbo);
 if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE){
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);
  failRequiredAsset(1,Error("The resized WebGL framebuffer is incomplete."));
  return null;
 }
 gl.disable(gl.DEPTH_TEST);bind(space);
 bindOrbit(orbit,photos);
 gl.bindVertexArray(null);gl.drawArrays(gl.TRIANGLES,0,3);
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);
 sceneRender.skyDrawn();return true;
}
const zoomHud=$("visor-zoom");
let zoomTimer,zoomCopy="";
function hideZoom(){clearTimeout(zoomTimer);zoomCopy="";zoomHud.hidden=true;}
function applyLens(next,notify=true){
 if(!sceneRender.lensApply(next))return;
 invalidate(3);invalidatePresentedPick();
 const badge=menuString("zoom_packet",Number(notify),next,Number(flightInputLive()),Number(engine.camera_mode(0)===0));
 if(badge.state){
  zoomCopy=badge.text;zoomHud.textContent=zoomCopy;zoomHud.hidden=false;
  if(menuPolicy.zoom_motion(!!zoomHud.animate,reducedCameraMotion.matches)){
   zoomHud.getAnimations().forEach(animation=>animation.cancel());
   zoomHud.animate([0,1,2].map(key=>({opacity:sceneRender.zoomKey(0,key),offset:sceneRender.zoomKey(1,key)})),badge.state);
  }
  clearTimeout(zoomTimer);zoomTimer=setTimeout(hideZoom,badge.state);
 }
}
function gesture(command,value=0,now=performance.now()){
 return startup?.flight_gesture(command,value,now)??0;
}
let pointerPolicy=null;
const pointerContacts=createPointerContacts(()=>pointerPolicy,()=>failRequiredAsset(2,Error("Cannot register the current native pointer.")));
const reducedCameraMotion=matchMedia("(prefers-reduced-motion: reduce)");
const waypoint=$("waypoint"),forwardMarker=$("reticle");
let markerPolicy=null, markerOverride=0;
const markerTarget={on:false,x:0,y:0,edge:0};
const markerForward={on:false,x:0,y:0,aim:false};
function syncMarkerFrame(target,x,y,edge,marker,fx,fy,alpha,ink,aim,route,aimOrRoute,px,py,mx,my){
 markerTarget.on=Boolean(target);markerTarget.x=x;markerTarget.y=y;markerTarget.edge=edge;
 markerForward.on=Boolean(ink);markerForward.x=fx;markerForward.y=fy;markerForward.aim=Boolean(aimOrRoute);
 waypoint.hidden=!target;forwardMarker.hidden=!marker;
 const place=(node,a,b)=>{
  const left=a+"%",top=b+"%";
  if(node.style.left!==left)node.style.left=left;
  if(node.style.top!==top)node.style.top=top;
 };
 if(target)place(waypoint,px,py);
 if(marker){
  place(forwardMarker,mx,my);
  const opacity=String(alpha);
  if(forwardMarker.style.opacity!==opacity)forwardMarker.style.opacity=opacity;
 }
 forwardMarker.classList.toggle("aim-cue",Boolean(aim));
 forwardMarker.classList.toggle("route-aim",Boolean(route));
}
function updateFlightMarkers(){
 if(!markerPolicy)return;
 const waypointData=relayPartsPolicy.waypoint(...renderEye,...renderBasis,...renderRoll,...renderOptics,sceneRender.lensValue(),
   visual[60],visual[61],visual[62],visual[63]);
 markerPolicy.marker_packet(startup.flight_view_active(active,menuPaused(),1),Number(canPlay()),Number(!document.hidden),
   ...waypointData,engine.forward_marker(0),engine.forward_marker(1),
   engine.forward_marker(2),sceneRender.lensValue(),hudRow?.[17]??0,hudRow?.[22]??0,markerOverride);
}

let powerArt=null;
let glow=null,relayDebris=null,relayPose=null,relaySparks=null,relayFx=null;
function relayAssetReady(){return menuPolicy?.relay_asset_ready()??0;}
function requestRelayAsset(event=1,fact=0){
 if(flightFailed())return;
 const packet=menuPolicy?.relay_asset(event,fact)??0;
 if(!(packet&1))return;
 engine?.relay_render_ready(relayAssetReady());
 void Promise.resolve().then(async()=>{
  const draw=await nativeEffects.debris(new URL("./relay-debris.d177323c7df79a78.mesh",import.meta.url),relayPartsPolicy.decodeDebris,["default","reload"][packet>>1&1],menuPolicy.relay_asset_deadline());
  if(flightFailed())return;
  if(typeof draw!=="function"||gl.isContextLost())throw Error("Relay renderer unavailable");
  relaySparks=nativeEffects.sparks();
  if(gl.isContextLost()||gl.getError()!==gl.NO_ERROR)throw Error("Relay WebGL initialization failed.");
  relayDebris=draw;invalidate();
  menuPolicy.relay_asset(3,0);engine?.relay_render_ready(relayAssetReady());
 }).catch(error=>{menuPolicy.relay_asset(4,0);engine?.relay_render_ready(relayAssetReady());failRequiredAsset(3,error);});
}
let menuPolicy=null,menuRows=null,menuText="";
const visualTelemetrySlots=new Array(7).fill("");
let visualFuelRatio=null;
let visualTelemetry={state:"",speed:null,altitude:null,fuel:null,capacity:null,oxygen:null,other:"",fuelRatio:null};
const hologramLayout=createHologramLayout(()=>menuPolicy);
let warningPolicy=null,warningObjective=0,warningText=[],warningPose=null;
let visorInstrument=null,inkWarning=null,inkState=false,hologramControls=null,missionPolicy=null,missionRows=null;
const missionDecoder=new TextDecoder();
let missionMetricText="";
function missionTextSpan(p,n){
 missionMetricText+=missionDecoder.decode(new Uint8Array(missionPolicy.memory.buffer,p,n));
}
function missionText(action,...facts){
 missionMetricText="";
 missionPolicy[action](...facts);
 return missionMetricText;
}
let inkBounds={width:0,height:0,safe:{}};
let visorCopy={section:"",objective:"",help:"",compact:"",prompt:""},visorBurn=false;
const hudEffects={touch:false,network:false,relay:false,retry:false,secondary:0,
 coast:false,secondaryCopy:"",coastCopy:"",networkCopy:["",""],networkVisible:[false,false],relayCopy:"",retryCopy:""};
function presentVisorCopy(section,objective,help,compact,prompt){
 visorCopy={section,objective,help,compact,prompt};
 text("objective",objective);text("help",help);text("compact-help",compact);
 const visible=menuPolicy.hud_copy_visible(compact.length,prompt.length);
 $("compact-help").hidden=!(visible&1);
 $("equipment-prompt").hidden=!(visible&2);
 text("equipment-prompt",prompt);text("exercise",section);
}
function visorCanvasBounds(){
 const width=canvas.clientWidth,height=canvas.clientHeight;
 if(menuPolicy.visor_bounds(0,width,height)){
  const css=getComputedStyle(main);
  const safe=Object.fromEntries(["top","right","bottom","left"].map(k=>[k,sceneRender.cssInset(css.getPropertyValue("--ink-"+k))]));
  inkBounds={width,height,safe};menuPolicy.visor_bounds(1,width,height);
 }
 return inkBounds;
}
function visorDisplay(width,height,show){
 return menuPolicy?.visor_display(active,canPlay(),show,engine.mission_message(),coarseShadow,engine.camera_mode(0),
   engine.field_grip(2,0),engine.field_grip(0,0),engine.field_grip(1,0),width,height,
   engine.interception_guidance(0),engine.debris_pose(0))??0;
}
function placeAccessibleTelemetry(layout){
 const n=$("flight-instrument"),style=n.style;
 const v=layout?.status;
 const positions=v?{left:v[0]+"px",top:v[1]+"px",width:v[2]+"px",right:"auto",bottom:"auto",maxWidth:"none"}:{};
 for(const k of ["left","top","width","right","bottom","maxWidth"]){
  const next=positions[k]??"";
  if(style[k]!==next)style[k]=next;
 }
}
function prepareVisorInk(show,detached){
 const {width,height,safe}=visorCanvasBounds();
 const display=visorDisplay(width,height,show),statusSlot=display&1,leaveWindow=Boolean(display&8);
 const layout=hologramLayout.visor(width,height,coarseShadow,safe,leaveWindow,statusSlot);
 placeAccessibleTelemetry(statusSlot?layout:null);
 if(!visorInstrument)return;
 const warning=inkWarning;
 const report={
   leaveWindow,statusSlot,
   ...visorCopy,telemetry:visualTelemetry,burn:visorBurn,
   zoom:zoomCopy,alert:warning?.label,
   target:markerTarget,marker:markerForward,
   warning:warning&&{x:warning.x,y:warning.y,angle:warning.angle},
 };
 const ink=sceneRender.ink(display,layout!==null);
 inkState=!!(ink&1);
 if(ink&2){
   if(inkState)document.documentElement.dataset.orbitalInk="visor";
   else delete document.documentElement.dataset.orbitalInk;
 }
 if(visorInstrument.prepare({layout:inkState?layout:null,density:menuPolicy.visor_canvas_density(canvas.width,width),report,detached}))invalidate();
}
// Maps packet addresses to DOM elements, not copy or panel policy.
const menuIds=[null,"resume","pause-options","pause-controls","pause-restart","pause-source",
 "pause-back","camera","quality-toggle",null,"flight-guide-0","flight-guide-1",
 "flight-guide-2","flight-guide-3","menu","move-stick","elevation-stick","flight-guide-4"];
const menuNode=slot=>slot===9?relaySound:$(menuIds[slot]);
function readMenu(){
 menuRows=[];
 const state=menuPolicy.interface_dom_packet(engine.interface_command(0),Number(!document.hidden),Number(canPlay()),
   Number(coarseShadow),engine.camera_mode(0),Number(nativeQuality),Number(soundSwitch.enabled()),Number(active));
 const rows=menuRows;menuRows=null;
 const visible=Array.from({length:menuPolicy.interface_row(-1)},(_,i)=>{
  const address=menuPolicy.interface_row(i);
  return [address,rows[address]];
 });
 return {state,title:rows[0],rows:visible};
}
function bindMenu(packet){
 const byId=new Map(packet.rows);
 for(const slot of [1,2,3,4,5,6,7,8,9,10,11,12,13,17]){
  const node=menuNode(slot),parts=byId.get(slot);node.hidden=!parts;
  if(!parts)continue;
  const copy=parts[4];
  if(node.textContent!==copy)node.textContent=copy;
 }
 if(packet.title?.[1]&&$("pause-heading").textContent!==packet.title[1])$("pause-heading").textContent=packet.title[1];
 const menu=byId.get(14);if(menu&&menuButton.textContent!==menu[0])menuButton.textContent=menu[0];
 for(const slot of [15,16])if(byId.has(slot))menuNode(slot).setAttribute("aria-label",byId.get(slot)[0]);
}
function menuString(action,...facts){
 menuText="";const state=menuPolicy[action](...facts);return {state,text:menuText};
}
const menuCSS=bindMenuCSS();
function prepareHologramInterface(){
 if(!menuPolicy)return;
 const packet=readMenu();bindMenu(packet);
 if(!hologramControls)return;
 const {width,height,safe}=visorCanvasBounds();
 const panelPlan=menuPolicy.interface_panel(packet.state),show=!!(panelPlan&1),withPanel=!!(panelPlan&2);
 const held=visorDisplay(width,height,false)&7;
 const box=canvas.getBoundingClientRect();
 const items=[];
 const position=(node,r)=>menuCSS.position(menuPolicy,node,box.left,box.top,...r);
 const item=(node,kind,label,extra={})=>{
  if(!node)return;
  const r=node.getBoundingClientRect();
  if(!menuPolicy.interface_item_admission(r.width,r.height))return;
  items.push({kind,label,rect:[menuPolicy.menu_dom_coordinate(0,box.left,r.left),menuPolicy.menu_dom_coordinate(0,box.top,r.top),r.width,r.height],focus:document.activeElement===node,hover:node.matches(":hover"),...extra});
 };
 const facts=[held,hudEffects.touch,hudEffects.network,hudEffects.relay,hudEffects.retry];
 const recipe=slot=>menuPolicy.menu_ink_recipe(packet.state,slot,...facts);
 const menuLayout=show?hologramLayout.menu(width,height,safe,withPanel?packet.rows.length:0):null;
 const panel=withPanel?{rect:menuLayout.panel,tag:packet.title[0],title:packet.title[1],status:packet.title[2]}:null;
 packet.rows.forEach(([slot,[label,value,mark]],i)=>{
  const style=recipe(slot),kind=style&7,node=menuNode(slot);
  if(!kind)return;
  if(kind===5){position(node,menuLayout.rows[i]);item(node,kind,label,{value,mark,danger:!!(style&8)});}
  if(kind===1){position(node,menuLayout.menu);item(node,kind,label);}
  if(kind===2)item(node,kind,label,{caption:!!(style&16),motion:[pointerPolicy.thumb_display(slot-15,0),pointerPolicy.thumb_display(slot-15,1)]});
 });
 const shortcuts=[
  [$("push-off"),!!hudEffects.secondary,hudEffects.secondaryCopy],
  [$("coast"),hudEffects.coast,hudEffects.coastCopy],
  ...touchButtons.map((node,i)=>[node,hudEffects.networkVisible[i],hudEffects.networkCopy[i]]),
  [relayLoadPanel,hudEffects.relay,hudEffects.relayCopy],[relayLoadRetry,hudEffects.retry,hudEffects.retryCopy]
 ];
 if(show)shortcuts.forEach(([node,visible,label],i)=>{
  const kind=recipe(18+i);
  if(kind&&visible)item(node,kind,label);
 });
 if(hologramControls.prepare({width,height,density:menuPolicy.visor_canvas_density(canvas.width,width),visible:show,panel,items}))invalidate();
}
function render(alpha) {
 if(!frame)return;
 const cssWidth=canvas.clientWidth,cssHeight=canvas.clientHeight;
 const density=pointerPolicy.viewport_density(cssWidth,cssHeight,devicePixelRatio,...hardDimensions,textureLimit,framebufferLimit);
 engine.quality_plan(cssWidth,cssHeight,density,Number(nativeQuality));
 const [w,h,fraction]=renderPlan;
 if(sceneRender.shade(fraction))invalidate();
 const backing=sceneRender.backing(w,h,canvas.width,canvas.height);
 if(backing&1){canvas.width=w;canvas.height=h;invalidatePresentedPick();}
 gl.viewport(0,0,w,h);
 // One owned presentation row; Wasm can grow or republish independently of WebGL.
 engine.project_viewport(alpha,w,h,sceneRender.avatarView(!!apolloBody,!!apolloBody?.stockEyeSeat));
 updateFlightMarkers();
 const pose=renderPose,camera={eye:renderEye,yaw:visual[41],pitch:visual[42]};
 const [x,y,z]=camera.eye;
 const viewport=pointerPolicy.render_view(pose[15],pose[32],visual[43],...renderOptics,sceneRender.lensValue(),!!apolloBody,!!apolloBody?.stockEyeSeat);
 const optics=viewOptics,depthClip=viewClip,roll=renderRoll;
 const orbit={spin:visual[48],center:renderCenter};
 const eva=!!(viewport&1);
 const stationView=!!(viewport&8),body=(viewport&16)?apolloBody:false,stockDepth=!!(viewport&32);
 const appleCamera={eye:camera.eye,basis:renderBasis,optics,roll};
 const appleVisible=relayPartsPolicy.appleFrame(!!apple,appleElapsed,appleRadius,appleCamera);
 const applePose=apple?relayPartsPolicy.apple:null;
 if(sceneRender.appleDirty(appleVisible,appleElapsed))invalidate();
 const introHeld=startup.opening_intro(0);
 const photos=sceneRender.photoStatus(0);
 const show=relayPartsPolicy.sceneVisibility(active,canPlay(),stationView,!document.hidden,
   introHeld,eva,upgradedSky,photos&1,engine.camera_mode(0));
 const scan=!!(show&1),thirdPerson=!!(show&8);
 if(show&4)fineEarth.update(h);
 prepareVisorInk(!!(show&2),thirdPerson);
 prepareHologramInterface();
 if(relayPartsPolicy.prepareCargo(stationView,!!cartridgeArt,flightInputLive(),camera.eye))invalidate();
 const cargo=relayPartsPolicy.cargo;
 const passes=sceneRender.plan(viewport,sceneRender.epoch(6),visual[58],apolloModelActive,upgradedPractical,upgradedSky,!!wosyWall,
   !!relayDebris,!!relayPose,!!relaySparks,!!relayFx?.visible,!!powerArt,!!cartridgeArt,!!cargo.located);
 const tracked=scan?engine.scan_contacts(appleElapsed,relayPartsPolicy.sceneContactMask(appleVisible,!!relayDebris,!!relayPose),sceneRender.lensValue()):0;
 contactRows.length=0;
 if(relayPartsPolicy.packet(!!(passes&32),appleCamera,scan,contactRows))invalidate();
 const relayParts=relayPartsPolicy.poses;
 if(contactInk?.prepare(contactRows,canvas.clientWidth,canvas.clientHeight,scan,cargo.scan))invalidate();
 const hullView={eye:camera.eye,basis:renderBasis,roll,optics};
 if(spacecraftArt.rackRedraw(eva,sceneRender.rackLights(0,frame[37]),hullView))invalidate();
 const draw=engine.draw_plan(sceneRender.epoch(0),w,h,Number(Boolean(apolloBody)),Number(upgradedSky));
 if(draw===0)return;
 if(hudRow)equipmentRow.set(equipmentSource);
 if(passes&1){
   sceneRender.epoch(5);
   gl.bindFramebuffer(gl.FRAMEBUFFER,shadowFbo);
   gl.viewport(0,0,shadowSize,shadowSize);gl.enable(gl.DEPTH_TEST);
   gl.clear(gl.DEPTH_BUFFER_BIT);gl.useProgram(depth.p);
   gl.enable(gl.POLYGON_OFFSET_FILL);sceneRender.bias(detailed);
   meshes(depth,eva);
   gl.disable(gl.POLYGON_OFFSET_FILL);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,w,h);
 }
 function bind(o){
  gl.useProgram(o.p);gl.uniform3f(o.eye,x,y,z);
  gl.uniform4f(o.basis,visual[54],visual[55],visual[56],visual[57]);
  gl.uniform2fv(o.optics,optics);
  gl.uniform1i(o.eva,Number(eva));gl.uniform2fv(o.roll,roll);
 }
 const cachedBackdrop=bakeBackdrop(bind,w,h,orbit,photos);
 if(cachedBackdrop===null)return false;
 const atlas=sceneRender.material(4);
 gl.clear(gl.DEPTH_BUFFER_BIT);
 gl.enable(gl.DEPTH_TEST);bind(scene);gl.uniform2fv(scene.depthClip,depthClip);
 gl.uniform1i(scene.rackLightMask,sceneRender.rackLights(1,0));
 bindEquipment(gl,scene,equipmentRow,flightInputLive(),sceneRender);
 gl.uniform1i(scene.practicalLighting,Number(upgradedPractical));gl.uniform1i(scene.lightingUpgrade,Number(upgradedSky));gl.uniform4fv(scene.earthLighting,orbit.center);
 // Both suit solvers use this same Wosy-derived rail anchor; shade only in contact.
 const rawGrip=avatarRig.stationGripPacket(pose);
 const [gripX,gripY,gripZ,gripProgress,gripRadius]=sceneRender.grip(passes,rawGrip);
 gl.uniform4f(scene.gripContact,gripX,gripY,gripZ,gripProgress);
 gl.uniform1f(scene.gripRadius,gripRadius);
 const grip=avatarRig.stationGripContact(rawGrip);
 gl.uniform1i(scene.routeLens,sceneRender.lens(canPlay(),pose[20]));gl.uniform1i(scene.cargoReady,cargo.ready);gl.uniform1i(scene.routeReach,pose[10]);
 gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,shadowTexture);gl.uniform1i(scene.sunMap,2);gl.uniform1i(scene.detailedShadow,Number(detailed));
 gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D_ARRAY,surfaceTexture);gl.uniform1i(scene.surfaceTile,4);gl.uniform1i(scene.armSurfaceReady,(atlas>>0&1));gl.uniform1i(scene.panelStampReady,(atlas>>1&1));gl.uniform1i(scene.pressureStampReady,(atlas>>2&1));gl.uniform1i(scene.fasciaStampReady,(atlas>>3&1));gl.uniform1i(scene.hullCoatReady,(atlas>>4&1));gl.uniform1i(scene.stationFinish,Number(stationFinish));
 let suitPose=pose,suitOptions=null,powerPart;
 const pick=sceneRender.pick(active,equipmentRow[8],!!engine.network_shape);
 sceneRender.executeColor(passes,Number(appleVisible),Number(Boolean(body)),pick,command=>{
  switch(command){
   case 1:{
    meshes(scene,eva,hullView,stationView);
    break;
   }
   case 2:{
    if(introHeld){
     flightLifecycle(21,Number(relayPartsPolicy.plaqueDismissal(thirdPerson,...pose.subarray(0,5),...wallView)));
    }
    wosyWall(bind,depthClip,orbitalSun,{eye:camera.eye,basis:renderBasis,optics,roll},
      plaqueActions,active,phase());
    break;
   }
   case 3:{
    apple(bind,depthClip,orbitalSun,applePose);
    break;
   }
   case 4:{
    sceneRender.appleDrawn(appleVisible,appleElapsed);
    break;
   }
   case 5:{
    relayDebris(bind,depthClip,orbitalSun,relayPose);
    break;
   }
   case 6:{
    for(const part of relayParts)relayDebris(bind,depthClip,orbitalSun,part);
    // Wosy publishes the persistent physical roster and visibility. Drawing
    // these instances never creates, teleports, or expires a body.
    for(const prop of relayPartsPolicy.fieldFrame(!!(passes&32),flightInputLive()))relayDebris(bind,depthClip,orbitalSun,prop);
    break;
   }
   case 7:{
    relaySparks(bind,depthClip,relayFx);
    break;
   }
   case 8:{
    powerPart=turnedMesh?.powerPose(stationView);
    return Number(Boolean(powerPart));
   }
   case 9:{
    powerArt(bind,depthClip,orbitalSun,powerPart.position,powerPart.extent,powerPart.reach);
    break;
   }
   case 10:{
    cartridgeArt(bind,depthClip,orbitalSun,cargo.position,cargo.axis,cargo.spin,cargo.glow,cargo.fill);
    break;
   }
   case 11:{
    if(openingDebug){
     const texture=wosyWall?.textureSize;
     timingTrace.opening([[performance.now(),appleElapsed,appleVisible,stockDepth],applePose?.center,
      [canvas.clientWidth,canvas.clientHeight,w,h],texture,camera.eye,renderBasis,optics,roll,pose,
      [startup.opening_intro(0),phase(),engine.network_status(0),engine.network_status(1)]],
      ()=>startup.opening_observation(openingDebug,appleElapsed),row=>{
       (window.orbitalEntryDiagnostics??=[]).push(row);
      });
    }
    break;
   }
   case 12:{
    const suit=sceneRender.suit(viewport,visual[53],pose,camera.eye);
    suitPose=suit.pose;
    suitOptions={camera:(suit.flags&1)?{eye:suit.eye,yaw:camera.yaw,pitch:camera.pitch}:camera,optics,thirdPerson:!!(suit.flags&2),cameraTransfer:!!(suit.flags&4),roll,sunDirection:orbitalSun,contact:grip,stationSun:!!(passes&512),earthLighting:(passes&1024)?orbit.center:null,shadowDetail:detailed,depthClip};
    body.draw(suitPose,suitOptions);
    break;
   }
   case 13:{
    wosyWall.observe(bind,depthClip);
    break;
   }
   case 14:{
    wosyWall?.suppress(plaqueActions);
    break;
   }
   case 15:{
    const q=pickSlots[sceneRender.frame(0)];
    q.w=w;q.h=h;q.eva=eva;q.body=body;
    q.pose.set(pose);q.depthClip.set(depthClip);q.eye.set(camera.eye);q.optics.set(optics);q.roll.set(roll);q.equipment.set(equipmentRow);q.basis.set(renderBasis);
    if(body){
     const {camera:c,earthLighting}=suitOptions;
     q.suitPose.set(suitPose);q.camera.eye.set(c.eye);q.camera.yaw=c.yaw;q.camera.pitch=c.pitch;
     if(earthLighting)q.earth.set(earthLighting);
     const o=Object.assign(q.options,suitOptions);
     o.camera=q.camera;o.optics=q.optics;o.roll=q.roll;o.depthClip=q.depthClip;o.earthLighting=earthLighting?q.earth:null;
    }
    break;
   }
   case 16:{
    // The background lies behind the mesh; early depth rejects the sky and globe
    // across the station rather than shading those pixels and drawing over them.
    gl.depthMask(false);
    if(cachedBackdrop){
      gl.useProgram(skyCopy.p);
      gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,skyTexture);gl.uniform1i(skyCopy.backdrop,3);
    }else{
      bind(space);bindOrbit(orbit,photos);
    }
    if(stationView){gl.depthRange(1,1);gl.depthFunc(gl.LEQUAL);}
    gl.bindVertexArray(null);gl.drawArrays(gl.TRIANGLES,0,3);gl.depthMask(true);
    if(stationView){gl.depthRange(0,1);gl.depthFunc(gl.LESS);}
    break;
   }
   case 17:{
    apolloBody.drawInteriorVisor();
    break;
   }
   case 18:{
    if(!glow){engine.reentry_shell();glow=nativeEffects.reentry(entryMesh,sceneRender.drawRecords(0,entryMesh.length));}
    engine.reentry_visual();
    glow(entrySample,renderBasis,optics,roll);
    break;
   }
  }
 });
 sceneRender.executeOverlays(command=>{
  switch(command){
   case 1:
    driftPolicy?.step(bind,depthClip,pointerPolicy.projected_raster(w,canvas.clientWidth),
      active,canPlay(),stationView,document.hidden,pose[9],tracked,performance.now(),frame);
    break;
   case 2:return startup.flight_ink_passes(menuPaused(),!!inkState);
   case 3:visorInstrument?.render(bootInk);break;
   case 4:contactInk?.render();break;
   case 5:hologramControls?.render();break;
   case 6:{
    if(!startup.opening_overlay(bootFrame!==null,!!bootRenderer,thirdPerson,document.hidden))break;
    const bounds=visorCanvasBounds();
    const layout=hologramLayout.visor(bounds.width,bounds.height,coarseShadow,bounds.safe,false,0);
    // A size without visor zones can still leave startup after its timeline.
    bootRenderer(bootFrame,bounds,layout?[layout.route,layout.status]:[]);
    if(!gl.isContextLost())flightSession(6,0,0,0);
    break;
   }
  }
 });
 const shown=pickSlots[sceneRender.frame(1,w,h,gl.isContextLost())];
 if(shown){
  shown.rect=canvas.getBoundingClientRect();
  lastPickCamera=shown;pickFrame=shown.equipment;
 }else invalidatePresentedPick();
 return Boolean(backing&2);
}
function createVisorArtTransport(getPolicy,controlInk){
 let vertices,numeric,readLabel,drawPacket;const decoder=new TextDecoder();
 const imports={visor_art_view:{
  label(pointer,length){readLabel=decoder.decode(new Uint8Array(getPolicy().memory.buffer,pointer,length));},
  draw_packet(zoneAddress,zoneCount,uvAddress,uvCount,motionAddress,motionCount){
   const memory=getPolicy().memory.buffer;
   drawPacket={
    zones:new Float32Array(memory,zoneAddress,zoneCount).slice(),
    coords:new Float32Array(memory,uvAddress,uvCount).slice(),
    motion:new Float32Array(memory,motionAddress,motionCount).slice()
   };
  },
  boot_buffer(address,length){vertices=new Float32Array(getPolicy().memory.buffer,address,length).slice();},
  number(i,a,b,c,d,e){numeric(a,b,c,d,e,i);}
 }};
 function label(i){readLabel="";getPolicy().visor_art_chapter(i);return readLabel;}
 function receive(fn,args,sink){numeric=sink;try{getPolicy()[fn](...args);}finally{numeric=null;}}
 function row(fn,...args){let out;receive(fn,args,(a,b,c,d,e)=>{out=[a,b,c,d,e];});return out;}
 function poseArgs(d,{marker:m,target:t,warning:a}){
  return [d.width,d.height,d.alertW,d.alertH,...d.route,...d.status,
   m?.on,m?.x??0,m?.y??0,m?.aim,t?.on,t?.x??0,t?.y??0,t?.edge,!!a,a?.x??0,a?.y??0,a?.angle??0];
 }
 function text(raw){
  const s=String(raw??""),w=getPolicy().hud_copy;w(0);
  for(let i=0;i<s.length;i++)w(1,s.charCodeAt(i),i);
  return s.slice(w(2),w(3));
 }
 return {imports,label,text,
  observe:(fields,density,hardware,alert)=>controlInk.observe(fields,()=>getPolicy().visor_observe(density,hardware,alert)),
  atlas:i=>row("visor_atlas_size",i).slice(0,4),
  raster:(i,density)=>row("visor_atlas_raster",i,density),
  tile(i,{route,status,alertW,alertH}){
   const args=[i,route[2],route[3],status[2],status[3],alertW,alertH];
   const [width,height,clearWidth,clearHeight]=row("visor_paint_tile",...args,0);
   const [sx,sy]=row("visor_paint_tile",...args,1);
   return {width,height,clearWidth,clearHeight,sx,sy};
  },
  drawRecords:()=>getPolicy().visor_draw_records(),
  uv:i=>row("visor_atlas_uv",i).slice(0,4),
  type:(i,w,n,k,low)=>row("visor_art_typography",i,w,n,k,low),
  boot(w,h,safe={},panels=[]){
   vertices=null;
   getPolicy().visor_boot_mesh(w,h,safe.left,safe.right,safe.top,safe.bottom,panels.length,...(panels[0]??[0,0,0,0]),...(panels[1]??[0,0,0,0]));
   if(!vertices)throw Error("WOSY visor mesh did not publish a buffer.");
   const out=vertices;vertices=null;return out;
  },
  progress:v=>getPolicy().visor_boot_progress(v),
  bootObserve:(...facts)=>controlInk.observe([facts],getPolicy().visor_boot_observe),
  bootObserved:()=>getPolicy().visor_boot_observed(),
  color(...args){readLabel="";getPolicy().hud_color(...args);return readLabel;},
  inkMetrics:id=>[0,1,2,3].map(lane=>getPolicy().hud_ink_token(id,lane)),
  metricOrder:flags=>[0,1,2,3,4].map(order=>getPolicy().hud_metric(order,...flags)),
  textWidth:(lane,width)=>getPolicy().hud_text_width(lane,width),
  promptFits:(...a)=>getPolicy().hud_prompt_fits(...a),
  dirtyLayers:(...a)=>getPolicy().hud_dirty_layers(...a),
  observerMask:(...a)=>getPolicy().hud_observer_mask(...a),
  telemetryRows:(...a)=>getPolicy().hud_telemetry_rows(...a),
  layoutRule:(id,flag=false,width=0)=>getPolicy().hud_layout(id,flag,width),
  choice:(...a)=>getPolicy().hud_choice(...a),blocks:(...a)=>getPolicy().hud_blocks(...a),
  cache:(...a)=>getPolicy().visor_cache(...a),
  path(k,w,h){const out=[];receive("visor_art_path",[k,w,h],(x,y,op)=>out.push([x,y,op]));return out;},
  compose(d,report,emit){receive("visor_art_compose",poseArgs(d,report),emit);},
  packedCompose(d,report){
   drawPacket=null;getPolicy().visor_packed_compose(...poseArgs(d,report));
   if(!drawPacket)throw Error("WOSY visor draw packet missing.");
   return drawPacket;
  },
  segments(...facts){const sink=facts.pop();receive("visor_paint_bar",facts,sink);}
 };
}
async function createFlightHud(bytes){
 let w;
 const labels=Array(8).fill(""),decode=new TextDecoder();
 w=(await WebAssembly.instantiate(bytes,{flight_view:{text(i,p,n){
  labels[i]+=decode.decode(new Uint8Array(w.memory.buffer,p,n));
 }}})).instance.exports;
 w._start();return {w,labels};
}
function dispatchCoast(request,repeated,time){
 if(!menuPolicy||!engine)return;
 engine.hud_view();
 const command=menuPolicy.coast_command(request,+active,+(canPlay()&&!menuPaused()),
   hudRow[22],engine.kit_status(),engine.input_status(),+repeated);
 if(command)engine.input_coast_at(time);
}
function hud(){
 if(!canPlay())return;

 const eva=frame[15]===1;
 engine.hud_view();
 const [speed,driftAngle,drift,isEntry,lost,,,flightStatus]=hudRow;
 const {w,labels}=flightHud, r=hudRow, kit=engine.kit_status(), play=+!menuPaused();
 labels.fill("");
 const flags=w.flight_packet(r[15],frame[16],r[16],r[17],r[18],r[19],r[20],r[21],r[22],r[6],r[5],+coarseShadow,r[8],kit,r[4]);
 const display=w.flight_display(r[8],active,flightStatus,lost);
 if(display&1)invalidate();

 const controls=menuString("flight_controls_packet",+active,play,isEntry,frame[29],
   +eva,+Boolean(apolloBody),engine.camera_mode(0),r[22],kit,engine.input_status());
 const buttons=controls.state;
 hudEffects.touch=!!(buttons&2);$("touch-controls").hidden=!hudEffects.touch;
 const coastButton=$("coast");
 const queriedSecondary=secondaryInput(0);
 const secondaryView=menuString("secondary_packet",queriedSecondary,Number(interceptionPointerCaptured()),+active);
 const nextSecondary=hudEffects.secondary=secondaryView.state;
 const secondButton=$("push-off");
 secondButton.hidden=!nextSecondary;
 hudEffects.secondaryCopy=secondaryView.text;
 if(nextSecondary){const text=hudEffects.secondaryCopy;if(secondButton.textContent!==text)secondButton.textContent=text;
  secondButton.setAttribute("aria-keyshortcuts",menuString("flight_dom_copy",0).text);}

 hudEffects.coast=!!(buttons&64);
 coastButton.hidden=!hudEffects.coast;
 const coastReset=menuPolicy.coast_command(0,+active,play,r[22],kit,engine.input_status(),0);
 if(coastReset)engine.input_action(coastReset);
 coastButton.setAttribute("aria-pressed",String(Boolean(buttons&128)));
 const cameraButton=$("camera");
 cameraButton.disabled=Boolean(buttons&16);
 cameraButton.setAttribute("aria-label",controls.text);
 cameraButton.setAttribute("aria-pressed",String(Boolean(buttons&32)));
 const instrument=$("flight-instrument");
 if(!instrument.hasAttribute("role")){
   instrument.removeAttribute("aria-hidden");
   instrument.setAttribute("role","region");
   instrument.setAttribute("aria-label",menuString("flight_dom_copy",1).text);
   instrument.setAttribute("aria-live","off");
 }

 const visor=!!(buttons&1);
 $("visor-instructions").hidden=!visor;
 $("controls").hidden=!visor;
 instrument.hidden=!visor;
 visorBurn=!!(flags&64);instrument.classList.toggle("burn",visorBurn);
 instrument.classList.toggle("contact",!!(display&2));

 $("flight-keys").hidden=!(buttons&8);$("entry-keys").hidden=!(buttons&4);
 text("systems",labels[7]);
 main.classList.toggle("signal-lost",!!(display&4));
 const facts=[+active,+(isEntry===1),+eva,flags>>5&1,
    flightStatus,speed,frame[31],engine.network_status(4),engine.network_status(0),frame[28],engine.entry_flow(5),frame[30]];
 visualTelemetrySlots.fill("");visualFuelRatio=null;
 text("flight-speed",menuString("telemetry_world",...facts).text);
 const [state,speedLabel,altitude,fuel,capacity,oxygen,other]=visualTelemetrySlots;
 visualTelemetry={state,speed:speedLabel||null,altitude:altitude||null,fuel:fuel||null,capacity:capacity||null,
   oxygen:oxygen||null,other,fuelRatio:visualFuelRatio};
 const vector=$("drift-vector");
 vector.style.opacity=String(drift);
 vector.style.transform="rotate("+driftAngle+"rad)";
 main.classList.toggle("console-hud",!!(flags&8));
 presentVisorCopy(labels[4],labels[0],labels[1],labels[3],labels[6]);
 updateNetworkHud();
}
function text(id,value){const node=$(id);if(node.textContent!==value)node.textContent=value;}
let timing;
const timingTrace=createFlightTraceTransport(()=>startup,()=>frame,{
 fact:index=>frameFacts[index](),
 effect:(op,a,b)=>frameEffects[op](a,b)??0,
 inputFrame:(period,ticks,endMs)=>engine.frame_input_alpha(period,ticks,endMs),
 lifecycleFact:index=>lifecycleFacts[index](),
 lifecycleEffect:(op,...fields)=>lifecycleEffects[op](...fields),
 panelCommand:code=>engine.interface_command(code),
 panelBack:()=>engine.interface_pause_back(),
 cameraToggle:(...facts)=>engine.camera_pause_toggle(...facts),
 cameraGesture:(...facts)=>engine.camera_gesture_effects(...facts)
});
function setupTiming(){
 const copy=(line,flag=0)=>menuString("timing_copy",line,flag).text;
 const panel=document.createElement("aside");
 panel.setAttribute("aria-label",copy(0));
 panel.className="orbital-timing";
 const readout=document.createElement("output"), start=document.createElement("button"), save=document.createElement("button");
 start.type=save.type="button";start.textContent=copy(1);save.textContent=copy(2);save.disabled=true;
 panel.append(readout,start,save);document.querySelector("main").append(panel);
 const renderer=sceneRender.timingRenderer(!!rendererInfo,!!rasterSoftware);
 start.onclick=()=>{
   const state=startup.timing_trace_toggle();
   start.textContent=copy(1,state);save.disabled=Boolean(menuPolicy.timing_save_disabled(state));
 };
 save.onclick=()=>{
   const bytes=timingTrace.collect(()=>startup.timing_trace_report(renderer));
   const url=URL.createObjectURL(new Blob(bytes,{type:"application/json"}));
   const a=document.createElement("a");a.href=url;
   a.download=timingTrace.text(startup.timing_trace_filename);a.click();
   setTimeout(()=>URL.revokeObjectURL(url),startup.timing_trace_revoke());
 };
 return t=>{
   const w=canvas.width,h=canvas.height;
   const event=startup.timing_trace_frame(t,startup.flight_view_active(active,0,!!frame),w,h);
   if(event&2)start.click();
   if(event&4)readout.textContent=timingTrace.text(()=>startup.timing_trace_readout(w,h));
 };

}
const frameFacts=[()=>Number(active),()=>Number(document.hidden),()=>Number(canPlay()),()=>Number(menuPaused())];
let cameraMoving=0;
const renderReceipt=operation=>{
 try{return Number(Boolean(operation()));}
 catch(error){failRequiredAsset(4,error);return -1;}
};
const frameEffects=[
 (period,age)=>{appleElapsed=age;engine.quality_adapt(period,Number(active),Number(nativeQuality),Number(rasterSoftware));},
 enabled=>relayAudio.setActive(Boolean(enabled)),
 age=>engine.field_begin(age),
 , // Simulation input now uses the typed input_frame import.
 time=>gesture(7,0,time),
 // Frame receipt 5 stays in WOSY and uses its separate lifecycle channel.
 ,
 (gate,period)=>{cameraMoving=engine.frame_camera_step(gate,period,reducedCameraMotion.matches);},
 ()=>{
  if(engine.input_status()&8)hud();
  const changed=relayPartsPolicy.updateEphemera(active,canPlay(),frame?.[15]??0,engine.kit_status());
  const {rock,sparks}=relayPartsPolicy.ephemera;relayPose=rock;relayFx=sparks;
  soundFeed.sample();wosyWall?.poll();
  sceneRender.motion(cameraMoving,changed,active,!!wosyWall?.needsProbe());
 },
 alpha=>renderReceipt(()=>render(alpha)),
 ()=>renderReceipt(()=>{requireCleanGpu(gl);return true;}),
 ()=>renderReceipt(()=>{clearOpening();publishEntry("running");}),
 time=>{updateNetworkHud();updateNetworkVisor();updateNetworkTouch();updateRelayReadiness();timing?.(time);}
];
function animate(time){
 if(flightFailed())return;
 requestAnimationFrame(animate);
 startup.flight_frame_dispatch(time);
}
const finePointer=matchMedia("(any-pointer: fine) and (any-hover: hover)");

const canCaptureDesktop=typeof canvas.requestPointerLock==="function";
const lockedLook=()=>document.pointerLockElement===canvas;
const desktopHint=$("desktop-mouse-hint");
function syncDesktopHint(){
 desktopHint.hidden=!pointerPolicy?.desktop_hint(finePointer.matches,lockedLook(),canCaptureDesktop);
}
finePointer.addEventListener("change",syncDesktopHint);
const captureEvent=kind=>pointerPolicy?.desktop_capture(kind,lockedLook(),canCaptureDesktop,active)??0;
function captureDesktopLook(){
 const effect=captureEvent(0);
 if(effect!==2)return effect===1;
 canvas.focus({preventScroll:true});
 try{canvas.requestPointerLock()?.catch(pointerLockFailed);return true;}
 catch{pointerLockFailed();return false;}
}
function pointerLockFailed(){captureEvent(1);syncDesktopHint();}
document.addEventListener("pointerlockerror",pointerLockFailed);
document.addEventListener("pointerlockchange",()=>{
 const effect=captureEvent(2);
 if(effect===3){document.exitPointerLock();return;}
 if(effect===4){clear();sendEscape(3);}
 if(effect)syncDesktopHint();
});
window.addEventListener("mousemove",e=>{
 const source=pointerPolicy?.desktop_motion(active,canPlay(),lockedLook(),e.target===canvas,e.buttons,e.sourceCapabilities?.firesTouchEvents,e.movementX,e.movementY);
 if(source)atNativeTime(e,()=>pointerPolicy.pointer_look(phase(),source-1,e.movementX,e.movementY));
});
function releaseDesktopLook(){
 if(lockedLook())document.exitPointerLock();
}
function receiveFixtureAction(result){
 if(result===0)return false;
 const accepted=missionPolicy?.mission_hud_notice(result,performance.now());
 if(accepted){invalidate();updateNetworkHud();}
 if(accepted===2)updateNetworkTouch();
 return accepted===1;
}
function useNearbyEquipment(){
 if(!pointerPolicy?.fixture_effect(active,canPlay()))return;
 receiveFixtureAction(engine.context_action());
}
syncDesktopHint();
function clearPointers(){pointerPolicy?.wheel_cancel();pointerContacts.clear();stickNodes.forEach(resetStickVisual);invalidatePresentedPick();}
function tryEquipment(clientX,clientY){
 if(!sceneRender.selection(0,active,canPlay(),!!lastPickCamera))return;
 const bounds=canvas.getBoundingClientRect(),shown=lastPickCamera.rect;
 const pick=pointerPolicy.pick_from_presented(gl.isContextLost(),lastPickCamera.w,lastPickCamera.h,canvas.width,canvas.height,
    shown.left,shown.top,shown.width,shown.height,bounds.left,bounds.top,bounds.width,bounds.height,clientX,clientY);
 if(pick<0){invalidatePresentedPick();return;}
 if(!pick)return;
 const x=pickNdc[0],y=pickNdc[1];
 const {eye,basis,optics,roll}=lastPickCamera;
 const result=pointerPolicy.presented_ray(x,y,...eye,...basis,...optics,...roll);
 const effect=sceneRender.selection(1,result,engine.world_pick_blocked(),pickFrame?.[8]??0,!!pickEquipment);
 if(effect===1)receiveFixtureAction(result);
 if(effect===2){
  const selected=pickEquipment(x,y,lastPickCamera,pickFrame);
  if(sceneRender.selection(2,selected))engine.equipment_activate(selected);
 }
}
main.addEventListener("pointerdown",e=>{
 if(pointerPolicy?.touch_roster_admit(active,e.pointerType==="touch",e.target===canvas,!!e.target?.closest?.(".thumb-zone")))pointerContacts.touchDown(e.pointerId);
},true);
for(const type of ["pointerup","pointercancel","lostpointercapture"])
 window.addEventListener(type,e=>pointerContacts.touchUp(e.pointerId),true);
function clear(){engine?.input_clear();clearPointers();}
canvas.addEventListener("wheel",e=>{
 const action=pointerPolicy?.wheel_intent(active,canPlay(),e.metaKey,e.altKey,e.cancelable,e.ctrlKey,e.deltaY,engine?.camera_mode(0)??0,engine?.interface_lens(0,0)??1,e.timeStamp,performance.now());
 if(!action)return;
 if(e.cancelable)e.preventDefault();
 const pixels=pointerPolicy.scroll_pixels(e.deltaY,e.deltaMode,canvas.clientHeight);
 if(action===2)gesture(6,pixels,e.timeStamp);
 if(action===3)applyLens(engine.interface_lens(2,pixels));
},{passive:false});
canvas.addEventListener("pointerdown",e=>{
 const press=pointerPolicy?.pointer_press(active,e.button,e.pointerType==="touch",e.pointerType==="mouse",pointerContacts.canMouse(active),canPlay(),lockedLook());
 if(!press)return;
 if(press===1){if(pointerContacts.beginFree(e,active))canvas.setPointerCapture(e.pointerId);return;}
 if(press===3){const r=canvas.getBoundingClientRect();tryEquipment(pointerPolicy.pointer_center(r.left,r.width),pointerPolicy.pointer_center(r.top,r.height));return;}
 if(press===4&&captureDesktopLook())return;
 pointerContacts.beginMouse(e);
 canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener("pointermove",e=>{
 if(e.pointerType==="touch"){
  if(atNativeTime(e,()=>pointerContacts.moveFree(e))===2&&e.cancelable)e.preventDefault();
  return;
 }
 atNativeTime(e,()=>pointerContacts.moveMouse(e,phase()));
});
for(const event of ["pointerup","pointercancel","lostpointercapture"])canvas.addEventListener(event,e=>{
 const route=pointerContacts.releaseRoute(e.pointerType==="touch",e.pointerId);
 const up=event==="pointerup";
 const release=[null,pointerContacts.endFree,pointerContacts.endMouse][route];
 if(release?.(e,up))tryEquipment(e.clientX,e.clientY);
});
function resetStickVisual(node){
 node.style.removeProperty("--stick-x");node.style.removeProperty("--stick-y");
}
// WOSY invokes look/stick imports synchronously during native event dispatch.
let dispatchTime;
function atNativeTime(event,run){
 const previous=dispatchTime;
 dispatchTime=event.timeStamp;
 try{return run();}finally{dispatchTime=previous;}
}
function applyThumb(zone,width,x,y,cssX,cssY){
 const node=stickNodes[zone];
 node.style.setProperty("--stick-x",`${cssX}px`);
 node.style.setProperty("--stick-y",`${cssY}px`);
 engine.input_stick_at(zone,width,x,y,dispatchTime);
}
stickNodes.forEach((node,zone)=>{
 const listen=(kind,e)=>atNativeTime(e,()=>pointerPolicy?.thumb_input(kind,zone,e.pointerId,e.pointerType==="touch",active,canPlay(),innerWidth,e.clientX,e.clientY));
 node.addEventListener("pointerdown",e=>{if(listen(2,e))node.setPointerCapture(e.pointerId);});
 node.addEventListener("pointermove",e=>listen(3,e));
 for(const type of ["pointerup","pointercancel","lostpointercapture"])node.addEventListener(type,e=>{
  if(listen(4,e)){resetStickVisual(node);engine.input_release_at(zone,e.timeStamp);}
 });
});
window.addEventListener("blur",e=>atNativeTime(e,()=>flightLifecycle(14,0,e)));
document.addEventListener("visibilitychange",e=>atNativeTime(e,()=>flightLifecycle(13,Number(document.hidden),e)));
function keyboardWord(value,i){
 return (value.charCodeAt(i)||0)+(value.charCodeAt(i+1)||0)*65536+(value.charCodeAt(i+2)||0)*4294967296;
}
function keyCode({code}){
 return menuPolicy.keyboard_code(code.length,...[0,3,6,9].map(i=>keyboardWord(code,i)));
}
const escapeKey=({key})=>menuPolicy?.keyboard_escape_key(key.length,keyboardWord(key,0),keyboardWord(key,3));
const keyMods=e=>menuPolicy.keyboard_modifiers(e.altKey,e.ctrlKey,e.metaKey);
function keyboardFocus(mode,node,shift){
 const targets=["select","input","textarea","[contenteditable]"].map(tag=>Boolean(node?.matches(tag)));
 const ancestors=["button","select","input","dialog","textarea","[contenteditable]","a"].map(tag=>Boolean(node?.closest(tag)));
 return menuPolicy.keyboard_focus(mode,...targets,node===plaqueLink,node===plaqueStart,node===plaqueControls,...ancestors,shift);
}
function flightKeyboard(e,down){
 if(!menuPolicy)return;
 const node=e.target instanceof HTMLElement?e.target:null;
 const blocked=keyboardFocus(0,node,e.shiftKey);
 const packet=menuPolicy.keyboard_flight(keyCode(e),Number(down),Number(active),Number(canPlay()),
   keyMods(e),blocked,Number(e.repeat),engine?.kit_status?.()??0);
 if(pointerPolicy?.keyboard_effect(packet))e.preventDefault();
 const action=pointerPolicy?.keyboard_dispatch(packet,down)??0,key=action&15;
 switch(action>>4){
  case 1:engine.input_key_at(key,1,e.timeStamp);break;
  case 2:engine.input_key_at(key,0,e.timeStamp);break;
  case 3:if(pointerPolicy.pointer_opener(key,phase()))e.preventDefault();break;
  case 4:dispatchCoast(1,e.repeat,e.timeStamp);break;
  case 5:useNearbyEquipment();break;
  case 6:engine.network_release();updateNetworkHud();updateNetworkTouch();break;
 }
}
window.addEventListener("keydown",e=>flightKeyboard(e,true));
window.addEventListener("keyup",e=>flightKeyboard(e,false));
const pauseDialog=$("pause"),menuButton=$("menu");
const quality=$("render-quality"),qualityLabel=quality.parentElement;
quality.addEventListener("change",()=>{
 if(!sceneRender)return;
 nativeQuality=!!sceneRender.quality(0,quality.selectedIndex);
 const url=new URL(location.href);
 if(nativeQuality)url.searchParams.set("quality","full");else url.searchParams.delete("quality");
 history.replaceState(null,"",url);
 if(engine)configureShadow();
 invalidate();
});
// Flight Session supplies receipt order and all game parameters. This table
// only performs the browser operations or forwards the chosen native arguments.
const lifecycleFacts=[
 ()=>Number(active),()=>Number(Boolean(engine)),()=>Number(wosyHome),
 ()=>Number(canPlay()),()=>frame?.[32]??0,()=>frame?.[15]??0,
 ()=>canvas.clientWidth,()=>canvas.clientHeight,()=>Number(Boolean(bootRenderer)),
 ()=>Number(reducedCameraMotion.matches),()=>Number(document.hidden),()=>Number(menuPaused()),
 ()=>Number(Boolean(apolloBody?.stockEyeSeat)),()=>visual?.length??0,()=>visual?.[42]??0,
 ()=>hudRow?.length??0,()=>hudRow?.[15]??0,()=>bootInk,()=>performance.now(),()=>Number(Boolean(apolloBody))
];
const lifecycleEffects=[
 ()=>configureShadow(),
 deck=>engine.select_deck(deck),
 (dt,thrust,x,y)=>engine.tick(dt,thrust,x,y),
 ()=>soundFeed.reset(),
 (kind,time)=>missionPolicy?.mission_hud_notice(kind,time),
 ()=>clearDriftProjection(),
 age=>{appleElapsed=age;},
 (held,start,end)=>{
  wallView=held?Array.from(frame.subarray(start,end)):null;
  main.toggleAttribute("data-wosy-intro",Boolean(held));
 },
 ()=>hideZoom(),
 (operation,value,notify)=>applyLens(engine.interface_lens(operation,value),Boolean(notify)),
 ()=>clear(),
 (entry,which)=>engine.frame_enter_exercise(entry,which),
 next=>{active=Boolean(next);},
 hidden=>{$("intro").hidden=Boolean(hidden);},
 ()=>hud(),
 ()=>requestRelayAsset(),
 ink=>{bootFrame=null;bootInk=ink;bootAnnouncement.textContent="";},
 ()=>reflectPhase(),
 portrait=>engine.opening_attitude(portrait),
 ()=>{plaqueSummary.hidden=false;},
 command=>engine.interface_command(command),
 ()=>pauseDialog.close(),
 position=>$([ "launch-settings","pause-settings" ][position]).append(qualityLabel),
 ()=>invalidate(),
 kind=>captureEvent(kind),
 ()=>canvas.focus({preventScroll:true}),
 ()=>captureDesktopLook(),
 ()=>releaseDesktopLook(),
 ()=>clearPointers(),
 (dt,flags)=>engine.input_advance(dt,flags),
 ()=>pauseDialog.showModal(),
 focus=>syncPausePanel($(["resume","pause-options","pause-controls","pause-back"][focus])),
 (branded,slot)=>{bootAnnouncement.textContent=menuString("opening_copy",branded,slot).text;},
 ()=>engine.hud_view(),
 (present,progress,ink)=>{bootFrame=present?progress:null;bootInk=ink;},
 arm=>engine.select_arm(arm),
 ()=>{for(const id of ["start","training","reentry"])$(id).disabled=false;},
 ()=>engine._start(),
 ()=>engine.celestial_profile(),
 ()=>engine.material_profile(),
 enabled=>relayAudio.setActive(Boolean(enabled)),
 flags=>invalidate(flags),
 ()=>invalidatePresentedPick()
];
$("camera").onclick=()=>flightLifecycle(20);
$("push-off").onclick=()=>secondaryInput(1,hudEffects.secondary);
$("coast").onclick=e=>dispatchCoast(1,false,e.timeStamp);
$("reset").onclick=()=>flightLifecycle(5);
function syncPausePanel(preferred){
 if(menuPolicy)bindMenu(readMenu());
 preferred?.focus();invalidate();
}
function sendEscape(kind,e){
 if(flightFailed())return;
 const packet=menuPolicy?.keyboard_escape(kind,e?keyMods(e):0,Number(Boolean(e?.repeat)),
   Number(canPlay()),phase(),Number(active),Number(menuPaused()),engine?.interface_command(0)??0,performance.now())??0;
 if(packet&256)e?.preventDefault();
 const action=packet&255;
 if(action===1)flightLifecycle(11);
 else if(action===2)flightLifecycle(7);
 else if(action===3)flightLifecycle(8);
 else if(action===4)flightLifecycle(16);
}
window.addEventListener("keyup",e=>{if(escapeKey(e))sendEscape(1,e);});
window.addEventListener("blur",()=>sendEscape(2));
window.addEventListener("keydown",e=>{if(escapeKey(e))sendEscape(0,e);});
pauseDialog.addEventListener("cancel",e=>sendEscape(4,e));
menuButton.onclick=()=>flightLifecycle(7);
$("resume").onclick=e=>flightLifecycle(8,0,e);
$("pause-options").onclick=()=>flightLifecycle(17);
$("pause-controls").onclick=()=>flightLifecycle(18);
$("pause-back").onclick=()=>flightLifecycle(19);
$("quality-toggle").onclick=()=>{
 quality.selectedIndex=sceneRender.quality(1,nativeQuality);
 quality.dispatchEvent(new Event("change"));invalidate();
};
$("pause-restart").onclick=()=>flightLifecycle(6);
["start","training","reentry"].forEach((name,slot)=>{
 $(name).onclick=e=>flightLifecycle(4,slot,e);
});
let room,hull,networkHull,hatchMesh;
function shadowBuffer(size){
   const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);
   gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT24,size,size);
   for(const mode of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,mode,gl.LINEAR);
   for(const axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,axis,gl.CLAMP_TO_EDGE);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL);
   const fbo=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);
   gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,tex,0);
   gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);
   if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error("Sun shadow buffer is unavailable.");
   gl.bindFramebuffer(gl.FRAMEBUFFER,null);
   return [tex,fbo];
 }
const relayAudio=createSuitAudio({browser:{AudioContext:window.AudioContext,navigator:window.navigator}});
const relaySound=document.createElement("button");
relaySound.type="button";$("pause-settings").append(relaySound);
let soundStorage,soundSwitch,soundFeed,relayPartsPolicy;
try{soundStorage=window.localStorage;}catch{}
try{
 if(!gl)throw Error("WebGL 2 is required to render the station.");
 const endpoint=[
  "./engine.d535f0bc22dc95c5.wasm","./mission.9f37e590af33dde6.wasm","./session.db7a2c98cdbd594e.wasm","./menu.0379b3d35b3da566.wasm",
  "./audio.fe1608b6ff25b683.wasm","./marker.301e1d1b80a81475.wasm","./flight_hud.07c85d3d210b2fa0.wasm","./pointer.3faaec39bc0799dd.wasm",
  "./warning.b38056fffe343602.wasm","./spacecraft.2bcdb569a7cc1dc6.wasm","./spacecraft-art.c6b70e46ab44b4ed.mesh","./relay_parts.6f55c60ec45b047e.wasm",
  "./contact_layout.6bc4273cd3fb58df.wasm","./drift.05f2610094ea0440.wasm","./apollo_hand.e76ce67136758745.wasm","./turned_mesh.eb5b9cce8e0be60f.wasm",
  "./visor_text.f9685e111bc94567.wasm","./render_scene.9afce8565f0dab03.wasm",
 ];
 const fetchAsset=(path,slot)=>(openingAssets>>slot&1)?fetch(new URL(path,import.meta.url)):null;
 const sessionResponse=await fetchAsset(endpoint[2],2).catch(cause=>{
  throw openingContractError("The WOSY flight session could not be downloaded.",cause);
 });
 let sessionExports,flags;
 try{
  if(!sessionResponse.ok)throw Error("Flight session could not be downloaded.");
  sessionExports=(await WebAssembly.instantiate(await sessionResponse.arrayBuffer(),timingTrace.imports)).instance.exports;
  const queryKeys=["entry","suit","entryDebug","quality","sky","practical","stationFinish","debug"];
  const optionFacts=queryKeys.map((name,slot)=>{
   const value=options.get(name)??"";
   return sessionExports.session_option_value(slot,value.length,...[0,3,6,9].map(i=>keyboardWord(value,i)));
  });
  flags=sessionExports.opening_options(1,...optionFacts);
  if(!Number.isInteger(flags)||flags<0||flags>255||(flags&1)!==openingMode||
     typeof sessionExports.session_opening_failure!=="function")throw Error("Invalid opening route receipt.");
 }catch(cause){
  throw openingContractError("The WOSY flight session did not confirm the opening route.",cause);
 }
 startup=sessionExports;
 openingFailureModel=sessionExports.session_opening_failure;
 ({session:flightSession}=sessionExports);
 openingDebug=flags&2;nativeQuality=!!(flags&4);
 wantsApollo=!!(flags&8);upgradedSky=!!(flags&16);upgradedPractical=!!(flags&32);
 stationFinish=flags>>6&1;
 quality.selectedIndex=Number(nativeQuality);
 flightLifecycle(0);
 const [response,hints,,menuResponse,soundResponse,markerResponse,flightHudResponse,pointerResponse,warningResponse,spacecraftResponse,spacecraftMeshResponse,relayPartsResponse,contactResponse,driftResponse,apolloHandResponse,meshResponse,visorTextResponse,sceneRenderResponse]=await Promise.all([
  ...endpoint.map((path,slot)=>slot===2?null:fetchAsset(path,slot)),
  initializeStationPrograms(),initializeNativePrograms()
 ]);
 if(!sceneRenderResponse.ok)throw Error("Scene render policy could not be downloaded.");
 sceneRender=await bindSceneRenderPolicy(await sceneRenderResponse.arrayBuffer(),gl.polygonOffset.bind(gl),rendererLabel);
 nativeEffects=bindBrowserEffects(gl,program,view,sceneRender);
 const hardware=sceneRender.renderer(rendererLabel.length);rasterSoftware=hardware&1;detailHardware=hardware&2;
 if(!hints.ok)throw Error("Mission HUD could not be downloaded.");
 if(!response.ok)throw Error("The station engine could not be downloaded.");
 const {instance}=await WebAssembly.instantiate(await response.arrayBuffer(),{
  orbital:{
   indexed:uploadIndexed,hands:()=>{},
   avatar_rig(p,n){rigRow=new Float64Array(engine.memory.buffer,p,n).slice();},
   material_art(p,n){if(n!==132)throw Error("Unexpected station material profile");materialArt=new Float64Array(engine.memory.buffer,p,n).slice();},
   star_anchor_input(p,n){new Uint8Array(engine.memory.buffer,p,n).set(anchorInput);},
   star_anchor_upload(p,n,w,h){
    gl.activeTexture(gl.TEXTURE10);gl.bindTexture(gl.TEXTURE_2D,starAnchors);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8UI,w,h,0,gl.RGBA_INTEGER,gl.UNSIGNED_BYTE,new Uint8Array(engine.memory.buffer,p,n));
   },
   // Persistent sky uniforms must survive the later star-atlas allocation.
   sky_art(p,n){if(n!==57)throw Error("Unexpected celestial profile");skyArt=new Float64Array(engine.memory.buffer,p,n).slice();},
   hud_view(p,n){if(n!==23)throw Error("Unexpected HUD projection");ownedHud.set(hudBorrow(p,n));hudRow=ownedHud;},
   render_budget(p,n){if(n!==3)throw Error("Unexpected renderer plan");renderPlan=new Float64Array(engine.memory.buffer,p,n).slice();},
   earth_tiles(p,n){if(n!==19)throw Error("Unexpected globe tile projection");tileRow=new Float64Array(engine.memory.buffer,p,n).slice();},
   entry_shell(p,n){if(n!==6144)throw Error("Unexpected entry shell");entryMesh=new Float32Array(engine.memory.buffer,p,n).slice();},
   entry_visual(p,n){if(n!==14)throw Error("Unexpected entry projection");entrySample=new Float64Array(engine.memory.buffer,p,n).slice();},
   visual(p,n){if(n!==64)throw Error("Unexpected station projection");visualRow.set(visualBorrow(p,n));visual=visualRow;},
   frame(p,n){if(n!==38)throw Error("Unexpected station frame");frameRow.set(frameBorrow(p,n));frame=frameRow;}
  },
  wasi_snapshot_preview1:{proc_exit(n){throw Error("Station exited: "+n);}}
 });
 engine=instance.exports;
 if(!relayPartsResponse.ok)throw Error("Relay parts presentation could not be downloaded.");
 relayPartsPolicy=await bindRelayParts(engine,await relayPartsResponse.arrayBuffer());
 if(!spacecraftResponse.ok||!spacecraftMeshResponse.ok)throw Error("Spacecraft art could not be downloaded.");
 spacecraftArt=await bindSpacecraftArt(engine,await spacecraftResponse.arrayBuffer(),await spacecraftMeshResponse.arrayBuffer());
 if(!soundResponse.ok)throw Error("Suit audio could not be downloaded.");
 soundFeed=await bindAudio({module:await soundResponse.arrayBuffer(),engine:()=>engine,device:relayAudio,continuousRelay:true,present:s=>{relaySound.textContent=s;}});
 soundSwitch=bindSwitch({policy:soundFeed,audio:relayAudio,button:relaySound,storage:soundStorage,invalidate:()=>{invalidate();}});
 const decoder=new TextDecoder();
 if(!warningResponse.ok)throw Error("Network warning policy could not be downloaded.");
 warningPolicy=(await WebAssembly.instantiate(await warningResponse.arrayBuffer(),{
  warning_scene:engine,warning_view:{
   text(field,p,n){warningText[field]=(warningText[field]??"")+decoder.decode(new Uint8Array(warningPolicy.memory.buffer,p,n));},
   number(field,n){warningText[field]=(warningText[field]??"")+String(n);},
   pose(...fields){warningPose=fields;}
  }
 })).instance.exports;
 warningPolicy._start();
 const hintModule=await WebAssembly.instantiate(await hints.arrayBuffer(),{wasi_snapshot_preview1:nativeWasi("Mission HUD"),mission_scene:engine,mission_view:{
  mission_prompt(p,n){
   if(n!==9)throw Error("Unexpected mission prompt");
   missionRows=new Float64Array(missionPolicy.memory.buffer,p,n).slice();
  },
  mission_copy:missionTextSpan,
  mission_metric_text:(base,length,offset)=>missionTextSpan(base+offset,length),
  mission_touch_copy:missionTextSpan
 }});
 missionPolicy=hintModule.instance.exports;
 missionPolicy._start();
 const controlInk=createControlInkTransport();
 const visorArt=createVisorArtTransport(()=>menuPolicy,controlInk);
 if(!menuResponse.ok)throw Error("Menu presentation could not be downloaded.");
 menuPolicy=(await WebAssembly.instantiate(await menuResponse.arrayBuffer(),{...controlInk.imports,...visorArt.imports,menu_css_browser:menuCSS.view,menu_view:{
  text(slot,part,p,n){
   const text=decoder.decode(new Uint8Array(menuPolicy.memory.buffer,p,n));
   if(menuRows){
    const row=menuRows[slot]??=[];
    if(part===5)row[4]+=text;
    else row[part]=text;
   }else menuText+=text;
  },
  integer(n){menuText+=String(n);}
 },menu_layout_view:hologramLayout.view,telemetry_view:{
  text(slot,p,n){visualTelemetrySlots[slot]+=decoder.decode(new Uint8Array(menuPolicy.memory.buffer,p,n));},
  integer(slot,n){visualTelemetrySlots[slot]+=String(n);},
  fuel_ratio(value){visualFuelRatio=value;}
 }})).instance.exports;
 menuPolicy._start();
 hudEffects.coastCopy=menuString("coast_copy").text;
 $("coast").textContent=hudEffects.coastCopy;
 if(flags&128)timing=setupTiming();
 const openingText=lane=>menuString("opening_copy",wosyHome,lane).text;
 const openingTitle=openingText(0);
 if(openingTitle){
  main.setAttribute("aria-label",openingTitle);
  const intro=$("intro");
  ["small","h1","p"].forEach((tag,i)=>{intro.querySelector(tag).textContent=openingText(i+1);});
 }
 if(!markerResponse.ok)throw Error("Flight marker policy could not be downloaded.");
 markerPolicy=(await WebAssembly.instantiate(await markerResponse.arrayBuffer(),{marker_out:{
  copy(id,p,n){
   const node=id===0?waypoint:forwardMarker;
   const glyph=decoder.decode(new Uint8Array(markerPolicy.memory.buffer,p,n));
   if(node.textContent!==glyph)node.textContent=glyph;
  },
  frame:syncMarkerFrame
 }})).instance.exports;
 markerPolicy._start();
 if(!flightHudResponse.ok)throw Error("Flight HUD could not be downloaded.");
 flightHud=await createFlightHud(await flightHudResponse.arrayBuffer());
 if(!pointerResponse.ok)throw Error("Pointer intent could not be downloaded.");
 pointerPolicy=await bindPointerIntent(await pointerResponse.arrayBuffer(),gesture,(dx,dy,kind)=>{
  if(kind===2){engine.tick(0,0,dx,dy);invalidate();}
  else if(kind===1)engine.input_pointer_at(dx,dy,1,dispatchTime);
  else engine.input_pointer_at(dx,dy,0,dispatchTime);
 },applyThumb,engine.world_use_ray,(a,b,c,d)=>{viewLanes[0]=a;viewLanes[1]=b;viewLanes[2]=c;viewLanes[3]=d;},(x,y)=>{pickNdc[0]=x;pickNdc[1]=y;});
 syncDesktopHint();
 for(const key of ["camera_advance","camera_scrub","camera_pause_toggle","camera_gesture_effects","interface_command","interface_actions","context_action","interface_lens","mission_message","mission_target","mission_bearing","visor_alert","visor_alert_value","relay_part_descriptor","relay_part_focus","relay_part_take","cooling_latch_action","cooling_fixture_ready","cargo_cycle","cargo_scene","cargo_guidance","cargo_shell","cargo_cycle_action","cargo_compartment","cargo_event","opening_prop","scan_contacts","scan_value","spare_descriptor","world_use_ray","world_pick_blocked","world_pick_target","field_debris_count","field_debris","field_prop","field_focus","field_ready","field_grip","field_begin","field_event","field_event_strength","secondary_input","interception_guidance","power_part","power_reseat","power_action","avatar_object_pose","avatar_object_motion"])if(typeof engine[key]!=="function")throw Error("The station engine is missing "+key+".");
 if(!apolloHandResponse.ok)throw Error("Apollo hand presentation could not be downloaded.");
 const handPolicy=await bindApolloHandPolicy(engine,await apolloHandResponse.arrayBuffer());
 avatarRig=bindAvatarRig(engine,produce=>{rigRow=null;produce();return rigRow;},handPolicy,relayPartsPolicy);flightLifecycle(12);
 orbitalSun=skyArt.subarray(0,3);
 const sun=sunShader(skyArt);
 scene=program(vs(materialArt),fs(sun,materialArt));space=program(svs,sfs(sun,skyArt));skyCopy=program(svs,skyCopyFS);depth=program(depthVS(sun),depthFS);room=batch();hull=batch();networkHull=batch();hatchMesh=batch();
 // Standard Canvas2D text into existing WebGL; does not ask Chrome for
 // experimental HTML-in-Canvas. The independent world plaque startup remains exact.
 if(driftResponse!==null){
  if(!driftResponse.ok)throw Error("Drift presentation could not be downloaded.");
  driftPolicy=await bindDriftPolicy(engine,await driftResponse.arrayBuffer(),createDriftProjection(gl,program,view));
 }
 if(!contactResponse.ok)throw Error("Contact presentation could not be downloaded.");
 contactInk=await createContactInk(gl,program,engine,await contactResponse.arrayBuffer());
 if(!meshResponse.ok)throw Error("Turned mesh could not be downloaded.");
 turnedMesh=await bindTurnedMesh(await meshResponse.arrayBuffer(),engine);
 cartridgeArt=nativeEffects.cartridge(turnedMesh,sceneRender.drawRecords(2,turnedMesh.cartridge.length));powerArt=nativeEffects.power(turnedMesh);
 if(wosyHome)bootRenderer=createVisorBoot(gl,program,visorArt,length=>sceneRender.drawRecords(1,length));
 hologramControls=createHologramControls(gl,program,menuPolicy,controlInk);
 document.documentElement.dataset.wosyHologram="";
 if(!visorTextResponse.ok)throw Error("Visor text presentation could not be downloaded.");
 const fitText=await bindVisorText(await visorTextResponse.arrayBuffer());
 visorInstrument=createVisorInstrument(gl,program,{fitText,art:visorArt});
 pickEquipment=equipmentPicker(gl,program(vs(materialArt),pickFragment),meshes,pointerPolicy,sceneRender);
 skyTexture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,skyTexture);
 for(const mode of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,mode,gl.LINEAR);
 for(const axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,axis,gl.CLAMP_TO_EDGE);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
 skyFbo=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,skyFbo);
 gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,skyTexture,0);
 if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error("Orbit backdrop buffer is unavailable.");
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);
 surfaceTexture=gl.createTexture();
 gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D_ARRAY,surfaceTexture);
 const mat=sceneRender.material,materialShape=sceneRender.materialShape;
 const placeholderLayers=materialShape(0,0);
 gl.texImage3D(gl.TEXTURE_2D_ARRAY,0,gl.RGBA8,1,1,placeholderLayers,0,gl.RGBA,gl.UNSIGNED_BYTE,Uint8Array.from({length:sceneRender.materialSeedSize()},(_,i)=>mat(5,i)));
 gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
 const surfaces=new Image(),maps=Array.from({length:materialShape(7,0)},()=>new Image());
 function bindMaterials(){gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D_ARRAY,surfaceTexture);}
 function putLayers(source,recipe){
  const tile=document.createElement("canvas"),ctx=tile.getContext("2d");
  for(const [x,y,sw,sh,size,layer,mip] of recipe){
   if(tile.width!==size||tile.height!==size){tile.width=tile.height=size;}
   ctx.clearRect(0,0,size,size);
   ctx.drawImage(source,x,y,sw,sh,0,0,size,size);
   gl.texSubImage3D(gl.TEXTURE_2D_ARRAY,mip,0,0,layer,size,size,1,gl.RGBA,gl.UNSIGNED_BYTE,tile);
  }
 }
 function uploaded(id){mat(2,id);invalidate();}
 async function uploadSkin(image,recipe){
  try{
   await image.decode();
   const options={premultiplyAlpha:"none",colorSpaceConversion:"none"};
   const maps=await Promise.all(recipe.map(async ([x,y,sw,sh,size,layer,mip])=>({
    bitmap:await createImageBitmap(image,x,y,sw,sh,options),size,layer,mip
   })));
   if(flightFailed()){for(const {bitmap} of maps)bitmap.close();return;}
   bindMaterials();
   for(const {bitmap,size,layer,mip} of maps){
    gl.texSubImage3D(gl.TEXTURE_2D_ARRAY,mip,0,0,layer,size,size,1,gl.RGBA,gl.UNSIGNED_BYTE,bitmap);bitmap.close();
   }
   gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
   requireCleanGpu(gl);
   uploaded(0);
  }catch(error){failRequiredAsset(5,error);}
 }
 function uploadMap(image,id){
  const plan=mat(1,id,image.complete,image.naturalWidth,image.naturalHeight);
  if(plan===-1){failRequiredAsset(startup.flight_material_asset(id),Error("Invalid material dimensions."));return;}
  if(plan<=0)return;
  const recipe=sceneRender.materialTiles(id);
  if(plan===1)return ()=>{void uploadSkin(image,recipe);};
  bindMaterials();
  if(plan===2){putLayers(image,recipe);gl.generateMipmap(gl.TEXTURE_2D_ARRAY);}
  if(plan===3)putLayers(image,recipe);
  return ()=>uploaded(id);
 }
 watchRequiredImage(surfaces,10,()=>{
  const side=mat(0,0,0,surfaces.width,surfaces.height);
  if(!side)throw Error("Invalid station surface atlas dimensions.");
  bindMaterials();
  gl.texImage3D(gl.TEXTURE_2D_ARRAY,0,gl.RGBA8,side,side,materialShape(1,0),0,gl.RGBA,gl.UNSIGNED_BYTE,null);
  putLayers(surfaces,sceneRender.materialTiles(-1));gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
  gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  return ()=>{
   mat(0,0,1,surfaces.width,surfaces.height);
   invalidate();maps.forEach((image,id)=>uploadRequiredAsset(startup.flight_material_asset(id),()=>uploadMap(image,id)));
  };
 });
 maps.forEach((image,id)=>watchRequiredImage(image,startup.flight_material_asset(id),()=>uploadMap(image,id)));
 maps[4].src=new URL("./hull-coat-wear.e794b130191905a7.webp",import.meta.url).href;
 surfaces.src=new URL("./surfaces.d5d73a93822733a7.jpg?v=2",import.meta.url).href;
 maps[0].src=new URL("./apollo-material.dc4fbd6c72e0f0f3.webp",import.meta.url).href;
 maps[1].src=new URL("./thermal-panel.76848c762e6d96ac.jpg?v=2",import.meta.url).href;
 maps[2].src=new URL("./pressure-skin.f4fc5fd5bf75ed8e.jpg",import.meta.url).href;
 maps[3].src=new URL("./cargo-fascia.3a6057ae54d51fd3.jpg?v=1",import.meta.url).href;
 fineEarth=earthDetail(gl,space.p,()=>{invalidate(3);},(now,height)=>{
  const scanned=engine.globe_tiles(now,height)===1;
  return {row:tileRow,scanned};
 },relayPartsPolicy.earth);
 earthTexture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,earthTexture);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,1,1,0,gl.RGB,gl.UNSIGNED_BYTE,Uint8Array.from({length:3},(_,lane)=>sceneRender.photoSeed(1,lane)));
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
 function loadEarth(url,quality){
  const earth=new Image();
  watchRequiredImage(earth,11,()=>{
   const facts=[quality,earth.width,earth.height,maxShadow],plan=engine.globe_photo(0,...facts);
   if(!plan)return;
   gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,earthTexture);
   let src=earth;
   if(plan===2){
    src=document.createElement("canvas");
    src.width=engine.globe_photo(1,...facts);src.height=engine.globe_photo(2,...facts);
    const ctx=src.getContext("2d");
    ctx.imageSmoothingQuality=["low","medium","high"][engine.globe_photo(4,...facts)];ctx.drawImage(earth,0,0,src.width,src.height);
   }
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,src);
  gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
   return ()=>{
    engine.globe_photo(3,...facts);sceneRender.photoStatus(1);invalidate(3);
   };
  });
  earth.src=url;
 }
 const low=sceneRender.earthAsset(getComputedStyle(main).getPropertyValue("--earth-fallback"),upgradedSky),photos=low.effects;
 if(photos&1)loadEarth(low.url,1);
 loadEarth(new URL("./earth.2450cc1a2815d084.jpg?v=2",import.meta.url).href,2);
 starTexture=gl.createTexture();gl.activeTexture(gl.TEXTURE7);gl.bindTexture(gl.TEXTURE_2D,starTexture);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,1,1,0,gl.RGB,gl.UNSIGNED_BYTE,Uint8Array.from({length:3},(_,lane)=>sceneRender.photoSeed(2,lane)));
 starAnchors=gl.createTexture();gl.activeTexture(gl.TEXTURE10);gl.bindTexture(gl.TEXTURE_2D,starAnchors);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8UI,1,1,0,gl.RGBA_INTEGER,gl.UNSIGNED_BYTE,new Uint8Array(4));
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
 moonTexture=gl.createTexture();gl.activeTexture(gl.TEXTURE9);gl.bindTexture(gl.TEXTURE_2D,moonTexture);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,Uint8Array.from({length:4},(_,lane)=>sceneRender.photoSeed(3,lane)));
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
 requireCleanGpu(gl);
 if(photos&2){
  const stars=new Image();
  stars.src=new URL("./nebula.a7ba51e0dca38534.jpg",import.meta.url).href;
  const anchors=fetch(new URL("./star-anchors.b6e165b898d512a2.bin",import.meta.url)).then(response=>{
   if(!response.ok||!response.body)throw Error("The angular star catalogue could not be loaded.");
   return new Response(response.body.pipeThrough(new globalThis.DecompressionStream("gzip"))).arrayBuffer();
  });
  Promise.all([stars.decode(),anchors]).then(([,raw])=>uploadRequiredAsset(12,()=>{
   anchorInput=new Uint8Array(raw);
   try{if(engine.star_anchor_decode(raw.byteLength)!==1)throw Error("The angular star catalogue is invalid or unavailable.");}
   finally{anchorInput=undefined;}
   gl.activeTexture(gl.TEXTURE7);gl.bindTexture(gl.TEXTURE_2D,starTexture);
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,stars);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.generateMipmap(gl.TEXTURE_2D);
   return ()=>{sceneRender.photoStatus(2);invalidate();};
  })).catch(error=>failRequiredAsset(12,error));
  const moon=new Image();
  watchRequiredImage(moon,13,()=>{
   gl.activeTexture(gl.TEXTURE9);gl.bindTexture(gl.TEXTURE_2D,moonTexture);
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,moon);
   return ()=>{sceneRender.photoStatus(3);invalidate();};
  });
  moon.src=new URL("./moon-relief.6f8448744d3387cb.webp?v=1",import.meta.url).href;
 }
 flightLifecycle(1);
 const suit=sessionExports.opening_suit;
 const mode=suit(0,wosyHome,wantsApollo);
 try{
  const load={
   1:()=>waitForSuit(loadApolloBody(gl,new URL("./apollo-body.eb11bcc9a7c48170.glb?v=1",import.meta.url),avatarRig,sun+sunCompare+earthLightingShader(materialArt),relayPartsPolicy),suit(2,0,0)),
   2:()=>loadProceduralSuit(gl,avatarRig)
  };
  const route=suit(3,mode,0),operation=load[route];
  if(!operation)throw Error("Invalid Wosy suit load receipt.");
  const body=await operation();
  const bodyReceipt=Number(Boolean(body))+Number(Boolean(body?.stockEyeSeat));
  if(!suit(4,mode,bodyReceipt))throw Error("Missing required suit geometry.");
  apolloModelActive=route===1;apolloBody=body;flightLifecycle(2);
 }catch(cause){
  reportOpeningFailure("apollo");
  throw Error("The EVA suit could not load. Reload to try again.",{cause});
 }
 if(wosyHome){
  const fail=(reason,error)=>{reportOpeningFailure(reason);throw error;};
  if(!supportsWosyWall(canvas,gl)){
   reportOpeningFailure("html-in-canvas");
   throw Error(HTML_IN_CANVAS_ERROR);
  }
  try{
   const response=await fetch(new URL("./plaque.6704d186477f05ad.wasm",import.meta.url));
   if(!response.ok)throw Error("Plaque policy could not be downloaded.");
   plaquePolicy=await bindPlaquePolicy(await response.arrayBuffer(),coarseShadow);
   wosyWall=await initWosyWall(canvas,gl,program,view,()=>invalidate(),{policy:plaquePolicy,focused:()=>Object.values(plaqueActions).map(node=>document.activeElement===node||node.matches(":hover"))});}
  catch(error){fail("plaque-art",error);}
  const words=plaquePolicy.words;
  describePlaque=()=>{
   const page=plaquePolicy.wasm.plaque_state(0,0,0,0,0);
   const description=plaquePolicy.description(page);
   plaqueControls.textContent=description.action;plaqueSummary.textContent=description.summary;
  };
  describePlaque();plaqueLink.textContent=words[8];plaqueLink.href=words[9];plaqueStart.textContent=words[5];
  try{
   appleRadius=engine.opening_prop(0,7);
   apple=await initApple(gl,program,view,appleRadius,relayPartsPolicy);
  }catch(cause){throw Error("The opening apple could not load. Reload to try again.",{cause});}
 }
 if(flightFailed())throw requiredAssetFailure;
 flightLifecycle(3);
 for(const id of ["start","training","reentry"])$(id)?.addEventListener("click",soundSwitch.activate,{capture:true});
 canvas.addEventListener("pointerdown",event=>{if(startup.audio_contact(menuPaused()))soundSwitch.activate(event);},{capture:true});
 window.addEventListener("blur",()=>flightLifecycle(15));
 requestAnimationFrame(animate);
}catch(e){
 applyOpeningFailure(openingFailureReceipt(0,e),e);
 console.error(e);
 throw e;
}

const networkCue=document.createElement("div");
networkCue.setAttribute("role","note");
networkCue.setAttribute("aria-live","off");
networkCue.className="network-visor";
networkCue.hidden=true;
const networkCueIcon=document.createElement("span"),networkCueLabel=document.createElement("span"),networkCueText=document.createElement("span");
networkCueIcon.setAttribute("aria-hidden","true");
networkCueLabel.setAttribute("aria-hidden","true");
networkCueLabel.className="visor-warning-label";
networkCueText.className="visor-ax-only";
networkCue.append(networkCueIcon,networkCueLabel,networkCueText);
document.body.append(networkCue);
function updateNetworkHud(){
 warningObjective=0;
 markerOverride=0;
 if(!flightInputLive()||!frame)return;
 const ptr=missionPolicy?.mission_hud_view(Number(coarseShadow),Number(interceptionPointerCaptured()),
    Number(Boolean(lastPickCamera)),Number(Boolean(cartridgeArt)),visual?.[38]??0,visual?.[39]??0,visual?.[40]??0,performance.now());
 if(!ptr)return;
 const row=missionRows;
 const read=field=>missionText("mission_hud_line",field,row[field],row[5],row[7],row[8]);
 markerOverride=Number(Boolean(row[6]));
 warningObjective=row[1];
 presentVisorCopy(read(0),read(1),read(2),read(3),read(4));
}

function updateNetworkVisor(){
 const bounds=canvas.getBoundingClientRect();
 const clip=lastPickCamera?.depthClip;
 warningText=[];warningPose=null;
 const proven=warningPolicy?.warning_packet(startup.flight_view_active(active,menuPaused(),1),Number(canPlay()),Number(!document.hidden),
    Number(Boolean(clip)),clip?.[0]??0,clip?.[1]??0,bounds.height,warningObjective)??0;
 const visible=Boolean(proven);
 inkWarning=visible?{label:warningText[0],x:warningPose[2],y:warningPose[3],angle:warningPose[4]}:null;
 networkCue.hidden=!visible;
 if(!visible){if(!networkCue.hasAttribute("aria-hidden"))networkCue.setAttribute("aria-hidden","true");return;}
 if(networkCue.hasAttribute("aria-hidden"))networkCue.removeAttribute("aria-hidden");
 if(networkCueText.textContent!==warningText[1])networkCueText.textContent=warningText[1];
 if(networkCueIcon.textContent!==warningText[2])networkCueIcon.textContent=warningText[2];
 if(networkCueLabel.textContent!==warningText[0])networkCueLabel.textContent=warningText[0];
 networkCue.style.left=warningPolicy.warning_dom_anchor(bounds.left,bounds.width,warningPose[0])+"px";
 networkCue.style.top=warningPolicy.warning_dom_anchor(bounds.top,bounds.height,warningPose[1])+"px";
 networkCueIcon.style.transform="rotate("+warningPose[4]+"deg)";
}
function forwardMissionShortcut(intent){
 const receipt=missionPolicy?.mission_hud_shortcut(intent,Number(flightInputLive()),relayAssetReady())??0;
 if(receipt===2)requestRelayAsset(6);
 if(receipt){updateNetworkHud();updateNetworkVisor();updateNetworkTouch();}
 return receipt;
}
function missionKeyboard(e,down){
 const node=e.target instanceof HTMLElement?e.target:null;
 const blocked=menuPolicy?keyboardFocus(1,node,e.shiftKey):0;
 const intent=menuPolicy?.keyboard_mission(keyCode(e),Number(down),keyMods(e),
    blocked,Number(e.repeat),Number(flightInputLive()))??0;
 if(intent===6){
   secondaryInput(2,0,e);
 }else if(intent&&forwardMissionShortcut(intent)&&down)e.preventDefault();
}
window.addEventListener("keydown",e=>missionKeyboard(e,true));
window.addEventListener("keyup",e=>missionKeyboard(e,false));
window.addEventListener("blur",()=>forwardMissionShortcut(2));
const networkTouch=document.createElement("div");
networkTouch.className="network-touch";networkTouch.hidden=true;
const touchButtons=[document.createElement("button"),document.createElement("button")];
const touchReceipts=new Int32Array(touchButtons.length);
function networkInput(i,op,e){
 const flags=missionPolicy?.mission_hud_capture(op,i,e?.pointerId,flightInputLive(),frame?.[15]??0,touchReceipts[i],relayAssetReady())??0;
 if(flags&2)requestRelayAsset(6);
 if(flags&4)e.stopPropagation();
 if(flags&8)e.preventDefault();
 if(flags&16)e.currentTarget.setPointerCapture(e.pointerId);
 if(flags&1){updateNetworkHud();updateNetworkVisor();updateNetworkTouch();}
}
touchButtons.forEach((button,i)=>{
 button.type="button";networkTouch.append(button);
 for(const [type,op] of [["pointerdown",0],["pointerup",1],["pointercancel",1],["lostpointercapture",1],["click",2]])
  button.addEventListener(type,e=>networkInput(i,op,e));
});
document.body.append(networkTouch);
window.addEventListener("blur",()=>touchButtons.forEach((_,i)=>networkInput(i,3)));
function interceptionPointerCaptured(){return missionPolicy?.mission_hud_capture(5)??0;}
function updateNetworkTouch(){
 if(!missionPolicy)return;
 const present=[];
 for(let i=0;i<touchButtons.length;i++){
  const button=touchButtons[i];
  const packet=missionPolicy.mission_hud_touch(Number(active),frame?.[15]??0,i,missionPolicy.mission_hud_capture(4,i));
  const effects=missionPolicy.mission_touch_host(packet);
  present[i]=packet;touchReceipts[i]=packet;
  hudEffects.networkVisible[i]=!!(effects&1);button.hidden=!hudEffects.networkVisible[i];
  if(effects&2){networkInput(i,3);continue;}
  const label=hudEffects.networkCopy[i]=missionText("mission_hud_touch_label",packet);
  if(button.textContent!==label)button.textContent=label;
 }
 hudEffects.network=!!missionPolicy.mission_touch_group(...present);networkTouch.hidden=!hudEffects.network;
}


function secondaryInput(kind,receipt=0,event){
 const result=engine?.secondary_input(kind,active,canPlay(),menuPaused(),receipt)??0;
 if(result&8)event?.preventDefault();
 if(kind&&(result&7)){invalidate();hud();updateNetworkHud();updateNetworkTouch();}
 return result&7;
}


const relayLoadPanel=document.createElement("div");
relayLoadPanel.className="relay-asset-state";relayLoadPanel.hidden=true;
const relayLoadText=document.createElement("output"),relayLoadRetry=document.createElement("button");
relayLoadText.setAttribute("aria-live","polite");
relayLoadRetry.type="button";if(menuPolicy)relayLoadRetry.textContent=hudEffects.retryCopy=menuString("relay_asset_display",1,0,0,0,0,0).text;
relayLoadPanel.append(relayLoadText,relayLoadRetry);document.body.append(relayLoadPanel);
function updateRelayReadiness(){
 if(!menuPolicy||!engine)return;
 const next=menuString("relay_asset_display",0,Number(active),frame?.[15]??0,engine.debris_pose(22),engine.kit_status(),engine.network_route(2));
 hudEffects.relay=!!(next.state&1);hudEffects.retry=!!(next.state&2);
 relayLoadPanel.hidden=!hudEffects.relay;relayLoadRetry.hidden=!hudEffects.retry;
 hudEffects.relayCopy=next.text;
 if(relayLoadText.textContent!==hudEffects.relayCopy)relayLoadText.textContent=hudEffects.relayCopy;
}
relayLoadRetry.addEventListener("click",()=>{
 requestRelayAsset(5,hudEffects.relay);updateRelayReadiness();
});
