import {bindTurnedMesh} from "./turned_mesh_bridge.f7f2be4f9da0e8c3.mjs";
import {createContactInk} from "./contact-ink-cargo-cycle.37bd91f6eb633d80.mjs";
import {initCartridgeArt} from "./coolant-cartridge-recessed.f83667bfab1aa16d.mjs";
import {createHologramControls,createControlInkTransport} from "./hologram-controls-held.5b508b7dd7c0b2e9.mjs";
import {createHologramLayout} from "./hologram-interface-layout.ef6f1b5484971116.mjs";
import {bindDriftPolicy,createDriftProjection} from "./drift-projection.62f20f3505e3f6a1.mjs";
import {bindSceneRenderPolicy,createFlightTraceTransport,requireCleanGpu} from "./scene-render-policy.efbbd417b59ad9f0.mjs";
import {createVisorBoot} from "./visor-boot-lidar-wosy.e248dcc9835aba84.mjs";
import {bindSpacecraftArt} from "./spacecraft-art.80695bde2f2e8920.mjs";
import {bindVisorText,createVisorInstrument} from "./visor-holograph-thin.2edf07776f2dabba.mjs";
import {initRelaySparks} from "./relay-effects-continuous.f0bdabbee1a3a59f.mjs";
import {createPowerModuleArt} from "./power-module-drawing.e50ab36a34862804.mjs";
import {createSuitAudio} from "./audio_device.0d267ed561ae2130.mjs";
import {bindAudio,bindSwitch} from "./audio_bridge.ef1b2647f0e8de95.mjs";
import {initRelayDebris} from "./field-debris-drawing.fcd18187fc8a6a3c.mjs";
import {bindRelayParts} from "./relay-parts-bridge.ad8332edbca9aad3.mjs";
let wosyWall=null,apple=null,appleElapsed=0,appleRadius=0;
import {createPointerContacts,bindPointerIntent} from "./pointer-intent.dc20cf2c2e21c030.mjs";
import {targetSurface,pickFragment,bindEquipment,equipmentPicker} from "./equipment-pick.b72d0a97892e5f88.mjs";
let flightHud;
import {reentryGlow} from "./reentry-glow.72f630912e46a439.mjs";
import {earthDetail} from "./earth-detail.a89364ae39879ff8.mjs";
import {exteriorSky} from "./exterior-sky-airglow.082b255dab68717e.mjs";
import {loadApolloBody,loadProceduralSuit} from "./apollo-woven-suit.49fb5a0ea7ef0f66.mjs";
import {bindAvatarRig,bindApolloHandPolicy} from "./rig-wosy-apple-cradle.61ce9df7a16d542e.mjs";
let avatarRig,rigRow;
const $ = id => document.getElementById(id);
const canvas = $("view");
const main = canvas.parentElement;
const options=new URLSearchParams(location.search);
const openingReceipt=Object.getOwnPropertyDescriptor(globalThis,"orbitalOpeningReceipt");
const openingMode=openingReceipt?.value;
const openingResourceReceipt=Object.getOwnPropertyDescriptor(globalThis,"orbitalOpeningResource");
const openingResource=openingResourceReceipt?.value;
const openingFault=Object.getOwnPropertyDescriptor(globalThis,"orbitalOpeningFault");
const embeddedOpeningFailure=openingFault?.value;
if(openingReceipt?.writable!==false||openingReceipt.configurable!==false||
   openingResourceReceipt?.writable!==false||openingResourceReceipt.configurable!==false||
   !(Object.is(openingResource,0)||openingResource===1)||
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
let startup,flightSession=null,frameClock=null,frameGate=null,exerciseRequest=null;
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
function beginWosyLaunch(){
 if(flightFailed())return;
 if(!startup.opening_begin(active,!!bootRenderer,reducedCameraMotion.matches))return;
 clear();reflectPhase();
 bootAnnouncement.textContent=menuString("opening_copy",wosyHome,4).text;
 engine.hud_view();
 canvas.focus({preventScroll:true});
}
function cancelWosyBoot(){
 flightSession(9,0,Number(wosyHome),0);
 bootFrame=null;bootInk=1;bootAnnouncement.textContent="";
 reflectPhase();
}
function updateWosyLaunch(t){
 const effects=startup.opening_tick(t,active,document.hidden,menuPaused(),!!apolloBody?.stockEyeSeat,
   visual?.length,visual?.[42],hudRow?.length,frame?.[15],hudRow?.[15],bootInk);
 const p=flightSession(8,0,0,0);
 bootFrame=p>=0?p:null;bootInk=flightSession(10,0,0,0);
 if(effects&2)invalidate();
 if(effects&1){
  clear();engine.input_advance(0,0);frameClock(1,t);reflectPhase();dismissWosyIntro();
  bootAnnouncement.textContent=menuString("opening_copy",wosyHome,5).text;
  requestRelayAsset();hud();
 }
}

function holdWosyIntro(){
 wallView=Array.from(frame.subarray(0,5));
 main.toggleAttribute("data-wosy-intro",!!startup.opening_intro(1));
}
function dismissWosyIntro(){
 wallView=null;
 main.toggleAttribute("data-wosy-intro",!!startup.opening_intro(2));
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
  else if(action===2){soundSwitch.activate(event);beginWosyLaunch();if(startup.opening_capture(1,0,!!(receipt&16),finePointer.matches,phase()))captureDesktopLook();}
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
const view = `
uniform vec3 eye;
uniform vec4 basis;
uniform vec2 optics;
uniform vec2 roll;
vec3 toEye(vec3 p) {
  p -= eye;
  vec3 q = vec3(basis.x*p.x+basis.y*p.z,p.y,-basis.y*p.x+basis.x*p.z);
  vec3 a=vec3(q.x,basis.z*q.y+basis.w*q.z,-basis.w*q.y+basis.z*q.z);
 return vec3(roll.x*a.x+roll.y*a.y,-roll.y*a.x+roll.x*a.y,a.z);
}
`;
const skinVertex=`
layout(location=3) in vec3 posClosed;
uniform vec4 armPose;
vec3 assetPoint(vec3 p){return armPose.w<0.?p:mix(p,posClosed,armPose.w)*.0001+armPose.xyz;}
`;
const vs = profile=>`#version 300 es
layout(location=0) in vec3 pos;
layout(location=1) in vec4 color;
layout(location=2) in vec2 mat;
layout(location=4) in vec3 openNormal;
layout(location=5) in vec3 closedNormal;
layout(location=6) in vec2 armUVLow;
out vec3 surface;
out vec3 world;
out vec2 material;
flat out int metalFinish;
flat out int cargoCollar;
out vec3 fittedNormal;
out vec2 armUV;
${view}
${skinVertex}
vec3 loadNormal(float code){
 uint enc=uint(-code)-1u;
 vec2 v=vec2(float(enc/255u),float(enc%255u))/127.-1.;
 vec3 n=vec3(v,1.-abs(v.x)-abs(v.y));
 if(n.z<0.)n.xy=(1.-abs(v.yx))*sign(v.xy+1e-6);
 return normalize(n);
}
uniform vec2 depthClip;
void main(){
 vec3 actual=assetPoint(pos);
 vec3 p=toEye(actual);
 gl_Position=vec4(p.x*optics.x,p.y*optics.y,-depthClip.x*p.z-depthClip.y,-p.z);
 surface=color.rgb;world=actual;material=armPose.w<0.?mat:vec2(.92,.181);
 metalFinish=0;
 cargoCollar=abs(material.y-1.20)<.0001?1:0;
 if(cargoCollar==1)material.y=.34;
 if(abs(material.y-${profile[113].toFixed(8)})<.00010){material.y=.11;metalFinish=1;}
 else if(abs(material.y-${profile[114].toFixed(8)})<.00010){material.y=.62;metalFinish=2;}
 else if(abs(material.y-${profile[115].toFixed(8)})<.00010){material.y=.632;metalFinish=3;}
 else if(abs(material.y-${profile[116].toFixed(8)})<.00010){material.y=.631;metalFinish=3;}
 else if(abs(material.y-${profile[117].toFixed(8)})<.00010){material.y=.719;metalFinish=4;}
 else if(abs(material.y-${profile[118].toFixed(8)})<.00010){material.y=.630;metalFinish=5;}
 else if(abs(material.y-${profile[119].toFixed(8)})<.00010){material.y=.62;metalFinish=5;}

 fittedNormal=armPose.w<0.?(mat.x<0.?loadNormal(mat.x):vec3(0.)):mix(openNormal,closedNormal,armPose.w);
 uint uvHigh=uint(round(color.a*255.));
 armUV=armPose.w<0.?vec2(0.):(vec2(uvHigh%16u,uvHigh/16u)*256.+armUVLow)/4095.;
}`;
// Wosy's one Sun drives the station, fitted suit, depth pass and sky.
let orbitalSun, skyArt,materialArt,anchorInput;
const glslVec=v=>"vec3("+Array.from(v,x=>x.toFixed(7)).join(",")+")";
const sunShader = profile => `
const vec3 sunDir=${glslVec(profile.subarray(0,3))};
vec3 lightClip(vec3 p){
 vec3 q=p-${glslVec(profile.subarray(9,12))};
 return vec3(dot(q,${glslVec(profile.subarray(3,6))})/${profile[12].toFixed(7)},
             dot(q,${glslVec(profile.subarray(6,9))})/${profile[12].toFixed(7)},
            -dot(q,sunDir)/${profile[13].toFixed(7)});
}

`;
const depthVS=sun=>`#version 300 es
layout(location=0) in vec3 pos;
${sun}
${skinVertex}
void main(){gl_Position=vec4(lightClip(assetPoint(pos)),1.);}
`;
const depthFS=`#version 300 es
precision mediump float;
void main(){}
`;
const sunCompare=`float shadowAt(vec3 p,vec3 n,float direct){
 if(detailedShadow==0){
   vec3 u=lightClip(p+n*.012)*.5+.5;
   if(any(greaterThan(u,vec3(1.)))||any(lessThan(u,vec3(0.))))return 1.;
   float shade=texture(sunMap,vec3(u.xy,u.z-.00112));
   if(renderFraction>.69){
     vec2 o=vec2(.00115,.00073);
     shade=shade*.50+texture(sunMap,vec3(u.xy+o,u.z-.00132))*.25+texture(sunMap,vec3(u.xy-o,u.z-.00132))*.25;
   }else if(shade>.002&&shade<.998){
     // Only refine already-fractional hardware visibility. The sparse
     // two-sided subtexel footprint is fixed relative to the Sun map;
     // no frame noise, postprocess blur, or larger mobile atlas.
     vec2 off=vec2(.71,.61)/vec2(textureSize(sunMap,0));
     shade=.40*shade+.30*texture(sunMap,vec3(u.xy+off,u.z-.00112))
                     +.30*texture(sunMap,vec3(u.xy-off,u.z-.00112));
   }
   return shade;
 }
 float incline=1.-direct;
 vec3 u=lightClip(p+n*(.004+.005*incline))*.5+.5;
 if(any(greaterThan(u,vec3(1.)))||any(lessThan(u,vec3(0.))))return 1.;
 float depth=u.z-(.00021+.00030*incline);
 return texture(sunMap,vec3(u.xy,depth));
}
`;
const earthLightingShader=profile=>{
 const n=i=>profile[i].toFixed(8);
 return `
uniform vec4 earthLighting;
float earthPhase(vec3 planet){
 // Hemisphere contribution follows illuminated fraction. Bound the
 // stylized Earth-shine floor to retain existing night navigation.
 return mix(${n(109)},1.,smoothstep(-1.,${n(110)},-dot(planet,sunDir)));
}
vec3 earthFill(vec3 n){
 vec3 planet=normalize(earthLighting.xyz);
 float r=earthLighting.w;
 float mu=dot(n,planet);
 float horizon=(1.-abs(mu));
 float spread=${n(111)}*r*horizon*horizon;
 float lighting=(max(0.,mu)+spread)*smoothstep(-r,r*.42,mu);
 return vec3(${n(103)},${n(104)},${n(105)})*earthPhase(planet)*lighting;
}
vec3 earthMetal(vec3 n,vec3 v,float metal){
 vec3 planet=normalize(earthLighting.xyz);
 float angular=dot(planet,reflect(-normalize(v),n));
 float outer=sqrt(max(0.,1.-earthLighting.w*earthLighting.w));
 float gain=smoothstep(outer-${n(112)},min(1.,outer+${n(112)}),angular);
 return vec3(${n(106)},${n(107)},${n(108)})*gain*earthPhase(planet)*metal;
}
`;
};
const exteriorMaterial=(sun,profile)=>{
const n=i=>profile[i].toFixed(8);
const v=i=>`vec3(${n(i)},${n(i+1)},${n(i+2)})`;
return `
uniform int eva;
uniform highp sampler2DShadow sunMap;
uniform int detailedShadow;
uniform int lightingUpgrade;
uniform bool practicalLighting;

uniform vec4 gripContact;
uniform int rackLightMask;
uniform float gripRadius;
uniform float renderFraction;
uniform highp sampler2DArray surfaceTile;
uniform bool armSurfaceReady;
uniform bool panelStampReady;
uniform bool pressureStampReady;
uniform bool fasciaStampReady;
uniform bool hullCoatReady;
uniform int stationFinish;
uniform int routeLens;
uniform int cargoReady;
uniform bool routeReach;
${sun}
${sunCompare}
${earthLightingShader(profile)}
// Wosy transfer_hatch lamp-centre coordinates (right, up, depth).
// Top and bottom rim fixtures face inward/down; recessed lamps throw forward
// through the cavity. The local baffle suppresses light behind the pressure skin.
vec2 practicalSource(vec3 P, vec3 N, vec3 V, vec3 source, vec3 axis, float power, float roughness) {
  vec3 d=source-P;
  float rr=dot(d,d);
  if(rr>.77)return vec2(0.);
  vec3 L=d*inversesqrt(max(rr,.0001));
  float receive=max(dot(N,L),0.);
  float cosine=dot(-L,axis);
  if(cosine<-.23)return vec2(0.);
  float beam=smoothstep(-.23,.58,cosine);
  float range=1.-smoothstep(.29,.77,rr);
  float a=power*beam*range/(rr+.026);
  float spec=0.;
  if(receive>0.){
    float h=dot(N,normalize(L+V));
    // Below this lobe bound the summed lamp error is below one code value.
    if(h>.57)spec=receive*pow(h,mix(54.,12.,roughness));
  }
  return vec2(receive+.11,spec)*a;
}
vec2 servicePractical(vec3 p,vec3 n,vec3 viewDir,float roughness,out bool inPort) {
  inPort=false;
  vec3 r=p-${v(5)};
  if(abs(r.x)>${n(10)}||abs(r.y)>${n(11)}||r.z<${n(12)}||r.z>${n(13)})return vec2(0.);
  vec3 xAxis=vec3(${n(8)},0.,-${n(9)}),zAxis=vec3(${n(9)},0.,${n(8)});
  vec3 P=vec3(dot(r,xAxis),r.y,dot(r,zAxis));
  float radius2=dot(P.xy,P.xy);
  if(P.z<${n(14)}||P.z>${n(15)}||radius2>${n(16)})return vec2(0.);
  inPort=true;
  float mask=(1.-smoothstep(${n(17)},${n(18)},radius2))*smoothstep(${n(19)},${n(20)},P.z)*(1.-smoothstep(${n(21)},${n(15)},P.z));
  if(mask<=0.)return vec2(0.);
  vec3 N=vec3(dot(n,xAxis),n.y,dot(n,zAxis));
  vec3 V=normalize(vec3(dot(viewDir,xAxis),viewDir.y,dot(viewDir,zAxis)));
  vec2 C=practicalSource(P,N,V,${v(22)},${v(25)},${n(28)},roughness);
  C+=practicalSource(P,N,V,${v(29)},${v(32)},${n(35)},roughness);
  C+=practicalSource(P,N,V,${v(36)},${v(39)},${n(42)},roughness);
  C+=practicalSource(P,N,V,${v(43)},${v(46)},${n(49)},roughness);
  return min(vec2(.89,.48),C*mask);
}

vec3 wingRear(float weathering,vec2 footprint){
  const vec2 extent=vec2(${n(85)},${n(86)});
  float x0=world.x<(${n(80)}+${n(85)}+${n(81)})*.5?${n(80)}:
    world.x<(${n(81)}+${n(85)}+${n(82)})*.5?${n(81)}:${n(82)};
  float z0=world.z<(${n(83)}+${n(86)}+${n(84)})*.5?${n(83)}:${n(84)};
  vec2 uv=clamp((world.xz-vec2(x0,z0))/extent,0.,1.);
  vec2 width=max(footprint/extent,vec2(.0004));
  vec2 edge=min(uv,1.-uv);
  float hoop=max(1.-smoothstep(${n(87)},${n(87)}+width.x,edge.x),
                 1.-smoothstep(${n(87)},${n(87)}+width.y,edge.y));
  float carrier=1.-smoothstep(${n(88)},${n(88)}+width.x,abs(uv.x-.5));
  float cradle=1.-smoothstep(${n(91)},${n(91)}+width.y,min(abs(uv.y-${n(89)}),abs(uv.y-${n(90)})));
  float lead=(1.-smoothstep(${n(93)},${n(93)}+width.x,abs(uv.x-${n(92)})))*
    (1.-smoothstep(${n(93)}*.5,${n(93)}*2.,width.x));
  vec3 panel=mix(${v(94)},${v(97)},max(hoop,max(carrier,cradle)));
  return mix(panel,${v(100)},lead*.73)*(.85+.26*weathering);
}
// Author-fixed material directions in metres. The axes are chosen by face,
// not by eye, and projected onto the physical panel before perturbing normals.
vec2 finishCoordinates(vec3 p, int face){
  if(face==0)return p.zy;
  if(face==1)return p.xz;
  return p.xy;
}
vec3 surfaceSlope(vec3 n,int face,vec2 slope){
  vec3 t=face==0?vec3(0.,0.,1.):vec3(1.,0.,0.);
  vec3 b=face==1?vec3(0.,0.,1.):vec3(0.,1.,0.);
  vec3 grad=t*slope.x+b*slope.y;
  return normalize(n+grad-n*dot(grad,n));
}
float finishHash(vec2 grid){
  vec3 p=fract(vec3(grid.xyx)*vec3(.1031,.1099,.0973));
  p+=dot(p,p.yzx+33.33);
  return fract((p.x+p.y)*p.z);
}
// x: incised groove, y: raised lip coverage, z: cut exposes bare alloy,
// w: signed slope of the sidewall along the scratch cross-section.
vec4 metalCuts(vec2 p,vec2 pixel){
  vec2 st=vec2(p.x*4.+p.y*.23,p.y*77.);
  vec2 fp=vec2(pixel.x*4.+pixel.y*.23,pixel.y*77.);
  if(fp.y>.62||fp.x>.55)return vec4(0.);
  float seed=finishHash(floor(st));
  vec2 q=fract(st);
  float lane=.26+.46*fract(seed*17.731);
  float side=q.y-lane-(q.x-.5)*.10*(fract(seed*6.29)-.5);
  float d=abs(side), aa=max(.018,.52*fp.y);
  float enabled=smoothstep(.42,.65,seed);
  float within=(1.-smoothstep(.21,.42,abs(q.x-.5+.12*(seed-.5))))*enabled;
  float visible=within*(1.-smoothstep(.19,.62,fp.y))*(1.-smoothstep(.16,.55,fp.x));
  float groove=1.-smoothstep(.045,.093+aa,d);
  float lip=(1.-smoothstep(.035,.073+aa,abs(d-.132)))*(1.-groove);
  float exposed=(1.-smoothstep(.026,.070+aa,d))*smoothstep(.63,.84,seed);
  float sidewall=sign(side)*(.13*groove+.095*lip);
  return vec4(groove,lip,exposed,sidewall)*visible;
}
// x/y are world-metre normal derivatives; z is padded seam coverage; w is
// the signed double-yarn relief. The quilt and weave have distinct cutoffs.
vec4 clothFinish(vec2 p,vec2 pixel){
  vec2 q=fract(p*vec2(2.35,2.75))-.5;
  vec2 qpix=pixel*vec2(2.35,2.75);
  float quiltFade=1.-smoothstep(.15,.55,max(qpix.x,qpix.y));
  vec2 edge=abs(q);
  vec2 s=smoothstep(vec2(.388),vec2(.484)+min(qpix*.42,vec2(.10)),edge);
  float seam=max(s.x,s.y)*quiltFade;
  vec2 bend=-sign(q)*smoothstep(vec2(.30),vec2(.455),edge)*
      (1.-smoothstep(vec2(.455),vec2(.499),edge))*.098*quiltFade;
  vec2 yarn=p*vec2(137.,173.);
  float yarnPixel=max(pixel.x*137.,pixel.y*173.);
  if(yarnPixel>=.42)return vec4(bend,seam,0.);
  float fade=1.-smoothstep(.12,.42,yarnPixel);
  vec2 angles=6.28318530718*yarn;
  vec2 odd=fract(floor(yarn)*.5)*2.-1.;
  vec2 thread=cos(angles);
  vec2 strand=sin(angles)*vec2(.019,.012)*odd.yx*fade;
  return vec4(bend+strand,seam,fade*(thread.x*(.63+.37*odd.y)+thread.y*(.63+.37*odd.x))*.5);
}
// A broad satin lobe following the machined horizontal tray face.
float rackSatin(vec3 normal,vec3 halfway){
  vec3 crossGrain=vec3(0.,1.,0.)-normal*normal.y;
  crossGrain*=inversesqrt(max(dot(crossGrain,crossGrain),1.e-5));
  vec3 alongGrain=cross(crossGrain,normal);
  vec2 slope=vec2(dot(halfway,alongGrain),dot(halfway,crossGrain))/max(.15,dot(normal,halfway));
  slope/=vec2(${n(123)},${n(122)});
  return exp(-dot(slope,slope));
}
vec3 sunColor(vec3 n,vec3 worldDx,vec3 worldDy){
 if(material.y>1.015&&material.y<1.055){
   int lane=int(floor((material.y-1.015)*100.));
   float signal=(rackLightMask&(1<<lane))!=0?.96:.16;
   return surface*signal;
 }
 bool steel=material.y>.56 && material.y<.69;
 bool rackTray=abs(material.y-${n(120)})<${n(121)};
 bool emitter=material.y>.8;
 bool upperBlanket=abs(material.y-${n(2)})<.0007;
 bool maskedPanel=abs(material.y-${n(1)})<.0007||upperBlanket;
 bool foil=maskedPanel || (material.y>.165 && material.y<.188 && surface.r>.52 && surface.b>surface.r*.78 && abs(n.x)>.86 && world.x<-1.3);
 bool suit=material.x>=0. && dot(fittedNormal,fittedNormal)>.25;
 bool armor=material.y>.705 && material.y<.735;
 bool solar=surface.b>2.*surface.r && material.y>.4 && material.y<.52;
 bool skin=suit&&armSurfaceReady;
 bool stamp=maskedPanel&&panelStampReady;
 bool pressure=pressureStampReady&&abs(material.y-${n(3)})<.0007;
 bool fascia=fasciaStampReady && material.y>.7558 && material.y<.7592;
 vec3 lamp=vec3(1.00,.91,.78);
 bool warm=surface.r>surface.b*1.53 && surface.g<surface.r*.86 && !emitter;
 bool blue=surface.b>surface.r*1.20 && surface.g>surface.r*1.08 && !solar;
 bool dark=max(surface.r,max(surface.g,surface.b))<.34;
 bool coatedHull=hullCoatReady&&!suit&&!foil&&!solar&&abs(material.y-.718)<.00010;
 // Actual Wosy shell/ledger, pressure bays and hatch's metal face/rings.
 // A narrow world-space constraint disambiguates shared .11/.62 geometry tags
 // instead of assigning all gray pixels (including rubber and blankets) metal.
 bool atHatch=world.x>-1.46&&world.x<-1.22&&abs(world.y-.27)<.90&&abs(world.z+2.60)<.90;
 bool hatchPlate=abs(material.y-.754)<.00010;
 bool hatchRim=abs(material.y-${n(75)})<.00008||(atHatch&&abs(material.y-.62)<.00010);
 bool nearSkin=world.x>-1.66&&world.x<-1.44&&world.y>-1.83&&world.y<1.87&&world.z>-13.&&world.z<1.80&&abs(n.x)>.75;
 bool ledger=nearSkin&&(abs(material.y-.11)<.00010||abs(material.y-.62)<.00010);
 bool namedPanel=abs(material.y-${n(3)})<.0007||abs(material.y-.718)<.00010;
 bool finishPanel=stationFinish>0&&eva==1&&!suit&&!solar&&!foil&&!emitter&&(hatchPlate||hatchRim||ledger||namedPanel);
 
 float layer=coatedHull?11.:skin?(armUV.x<.5?6.:7.) :fascia?10.:pressure?9.:stamp?8.:suit||foil?2.:warm?3.:dark?4.:blue?5.:steel?1.:0.;
 vec3 wall=abs(n);
 vec2 tex=wall.x>max(wall.y,wall.z)?world.zy:wall.y>wall.z?world.xz:world.xy;
 vec2 uv=vec2(armUV.x*2.-(layer==7.?1.:0.),armUV.y);
 vec2 panelUV=vec2(0.),thermalUV=vec2(0.);
 if(foil){
  panelUV=vec2((world.z+11.6)/2.48,(world.y+1.62)/.86);
  bool alternate=mod(floor(panelUV.x)+floor(panelUV.y),2.)>.5;
  thermalUV=alternate?vec2(1.-panelUV.x,panelUV.y):panelUV;
  if(stamp){
   vec2 registered=vec2((world.z+${n(62)})/${n(63)},1.-(world.y+(upperBlanket?${n(64)}:${n(65)}))/${n(66)});
   if(upperBlanket)registered.x=1.-registered.x;
   thermalUV=clamp(registered,vec2(.002),vec2(.998));
  }
 }
 vec2 grain=skin?uv:fascia?clamp(vec2(world.x-${n(69)},1.-(world.y-${n(70)}+clamp((material.y-${n(4)})*${n(71)},0.,${n(72)}))/${n(73)}),.003,.997):pressure?clamp(vec2((world.z+${n(67)})/${n(63)},1.-(world.y+${n(65)})/${n(68)}),.002,.998):layer==1.?vec2(world.x*.87,(world.y*.78+world.z*.43)*1.42):
   suit?tex*vec2(13.5,16.):foil?thermalUV:
   layer==4.?tex*1.8:tex*vec2(.91,1.14);
 if(coatedHull)grain=tex*.46;
 vec4 texel=texture(surfaceTile,vec3(grain,layer));
 vec3 sheet=texel.rgb;
 float polish=pressure?47.:layer==1.?70.:layer==3.?36.:layer==5.?40.:29.;
 float metal=pressure?.17:layer==1.?.49:layer==3.?.21:solar?.18:.075;
 float roughness=.60;
 if(practicalLighting&&steel&&layer==1.&&!foil&&!suit){
   // Oxide patches vary the highlight on the same sampled weathering map,
   // not by placing a color filter over the material or the sunlight.
   float burnish=smoothstep(.29,.73,texel.r);
   roughness=mix(.74,.28,burnish);
   polish=mix(25.,81.,burnish);
   metal*=mix(.82,1.18,burnish);
 }
 if(practicalLighting&&foil){roughness=.73;polish=19.;metal*=.72;}
 if(skin){
   vec3 q=cross(dFdy(world),n),p=cross(n,dFdx(world));
   vec2 a=dFdx(uv),b=dFdy(uv);
   vec3 t=q*a.x+p*b.x, k=q*a.y+p*b.y;
   float gain=inversesqrt(max(1.e-8,max(dot(t,t),dot(k,k))));
   vec2 detail=(sheet.gb*2.-1.);
   n=normalize(n+(t*detail.x+k*detail.y)*gain*.80);
   float skinRough=min(1.,texel.a/.85);
   polish=mix(82.,19.,skinRough);metal=mix(.125,.052,skinRough);
 }
 // Only tagged steel/alloy gets the finish; paints, glass, suit and
 // photovoltaic panels never pick up scratch roughness or extra light.
 bool woven=eva==1&&!suit&&(foil||abs(material.y-.695)<.0005);
 bool scratchable=stationFinish>0&&eva==1&&!suit&&!solar&&!foil&&!woven&&!emitter
   &&(metalFinish==1||metalFinish==2||metalFinish==3||hatchRim);
 vec4 cuts=vec4(0.),cloth=vec4(0.);
 vec3 optical=n;
 if(woven||scratchable){
   int face=wall.x>max(wall.y,wall.z)?0:wall.y>wall.z?1:2;
   vec2 physicalUV=finishCoordinates(world,face);
   vec2 footprint=abs(finishCoordinates(worldDx,face))+abs(finishCoordinates(worldDy,face));
   if(woven){
     cloth=clothFinish(physicalUV,footprint);
     optical=surfaceSlope(n,face,cloth.xy);
     polish=mix(polish,14.,cloth.z*.63);
   }else{
     cuts=metalCuts(physicalUV,footprint);
     optical=surfaceSlope(n,face,vec2(.035*cuts.w,cuts.w));
     polish=mix(polish,96.,cuts.z*.68);
   }
 }
 float direct=max(dot(n,sunDir),0.);
 bool doorPlate=abs(material.y-.754)<.0007;
 float shadow=direct>0. ? shadowAt(world+(doorPlate?n*.018:vec3(0.)),n,direct):0.;
 float spec=0.;
 float directMetal=metal;
 float sunFinish=0.;
 if(shadow>0.){
   vec3 halfway=normalize(sunDir+normalize(eye-world));
   float lobe=max(dot(optical,halfway),0.);
   bool turnedRail=abs(material.y-${n(0)})<.00013;
   bool alloy=abs(material.y-${n(75)})<.00008;
   if(turnedRail){
     // Turned rail shells have a narrow lobe across the brushed grain.
     lobe=min(1.,lobe*inversesqrt(max(.32,1.-.87*halfway.x*halfway.x)));
     polish=134.;
     directMetal=1.08;
     metal=1.08;
   }
   if(practicalLighting&&abs(material.y-${n(75)})<.00008){
     float bevel=1.-abs(n.x);
     polish=mix(${n(76)},${n(77)},bevel);
     directMetal=${n(78)};
   }
   spec=pow(lobe,polish);
   if(rackTray){
     spec=rackSatin(n,halfway);
     directMetal=${n(124)};
     metal=${n(125)};
   }
   // Tagged only. Leave the direct diffuse, broad existing machined lobe and
   // distant material appearance intact; a second finish cannot darken them.
   bool panel=abs(material.y-.718)<.00010||abs(material.y-${n(3)})<.0007;
   float nh=dot(n,halfway);
   if(stationFinish>0&&eva==1&&!suit&&!foil&&!solar&&(turnedRail||alloy||panel)&&nh>.56){
     float burnish=smoothstep(.24,.83,sheet.r);
     float gloss=turnedRail?mix(16.,48.,burnish):alloy?mix(21.,53.,burnish):mix(7.5,19.,burnish);
     // Approximate normalized half-vector distribution, scaled for the finite
     // Sun footprint. Only the existing lit/shadowed contribution is touched.
     float lobeGain=(gloss+2.)*.011;
     float weight=turnedRail?.71:alloy?.48:.58;
     float roughSpot=pow(clamp(nh,0.,1.),gloss);
     sunFinish=direct*weight*min(.52,lobeGain*roughSpot);
   }
 }
 vec3 tint=layer==0.||stamp||pressure||fascia?vec3(1.21,1.23,1.25):layer==1.?vec3(1.78,1.80,1.84):
    layer==2.?vec3(1.18,1.23,1.30):layer==3.?vec3(1.22,1.56,2.40):
    layer==4.?vec3(2.70,2.70,2.70):vec3(2.05,1.72,1.59);
 vec3 col=surface*mix(vec3(.87),sheet*tint,suit?.36:foil?.93:.82);
 if(coatedHull){
   // Map the generated tile around the baseline panel mean without relighting it.
   float variation=clamp((dot(sheet,vec3(.2126,.7152,.0722))-.738)*8.,-.15,.15);
   col=surface*(1.02+variation);

 }
 if(skin){
   float vertexLuma=dot(surface,vec3(.2126,.7152,.0722));
   col=surface*clamp(sheet.r/max(.018,vertexLuma),.25,2.5);
   float trimWeight=smoothstep(.875,.96,texel.a);
   col=mix(col,sheet.r*vec3(1.26,.53,.15),trimWeight);
 }
 if(woven)col*=1.-.12*cloth.z+.078*cloth.w;
 if(scratchable)col*=1.-.145*cuts.x+.071*cuts.y+.089*cuts.z;
 if(layer==1.)spec*=.78+.43*sheet.r;
 if(armor){col*=1.045;spec+=.07*direct*sheet.r;}
 if(foil){
    vec2 edgeDelta=abs(fract(panelUV)-.5);
    float binding=smoothstep(.445,.499,max(edgeDelta.x,edgeDelta.y));
    col*=1.-binding*.11;
    spec+=.058*direct*(1.-binding*.74);
 }
 if(solar){
    vec2 uv=tex*vec2(4.5,6.0);
    vec2 cells=abs(fract(uv)-.5)*2.;
    float width=max(fwidth(uv.x),fwidth(uv.y));
    float thin=smoothstep(.86-width,.98,max(cells.x,cells.y))*(1.-smoothstep(.18,.6,width));
    float bus=1.-smoothstep(.018,.018+max(fwidth(tex.x),.002),abs(fract(tex.x*1.50+.5)-.5));
    vec3 photovoltaic=mix(col*(.84+sheet.r*.3),vec3(.19,.32,.63),.22);
    col=mix(photovoltaic,vec3(.55,.51,.38),max(thin*.79,bus*.64));
    if(n.y<-.45)col=mix(col,vec3(.30,.28,.215)*(.76+.32*sheet.r),.85);
    if(practicalLighting&&n.y<-.45&&abs(material.y-${n(79)})<.00008)col=wingRear(sheet.r,abs(worldDx.xz)+abs(worldDy.xz));
 }
 if(abs(material.y-.697)<.0005){
    float fresnel=pow(1.-abs(dot(n,normalize(eye-world))),3.);
    col=mix(vec3(.016,.054,.080),vec3(.20,.36,.47),.16+.72*fresnel);
    spec+=pow(max(0.,dot(reflect(-sunDir,n),normalize(eye-world))),120.)*.8;
 }
 if(abs(material.y-.695)<.0005){
    float stitch=cloth.z;
    float crease=texture(surfaceTile,vec3(tex*1.65,2.)).r;
    col*=.70+.38*crease-.20*stitch;spec+=.12*crease*direct;
 }
 if(abs(material.y-.692)<.0005){
    float groove=abs(fract(tex.x*4.)-.5);
    float ink=1.-smoothstep(.04,.04+max(fwidth(tex.x*4.),.02),groove);
    col*=1.-.34*ink;
 }
 vec3 ambient=mix(vec3(.09,.12,.18),vec3(.23,.39,.51),max(0.,-n.y)*.75+max(0.,n.x)*.19);
 if(lightingUpgrade==1){
   ambient=vec3(.055,.075,.115)+earthFill(n);
 }
 if(layer==1.&&lightingUpgrade!=1){
   float skyReflect=smoothstep(-.5,.6,n.y);
   ambient+=mix(vec3(.06,.125,.20),vec3(.026,.028,.022),skyReflect)*(.40+.60*sheet.b);
 }
 // max, not an additive face sheen: retain the strongest original rail
 // reflection pixel for pixel, permit a new hotspot where a finish catches it.
 if(finishPanel){
   // Registration follows the face rather than the screen. Reuse the existing
   // atlas wear and antialias drawn mill marks at distance. Darkening is
   // localized to the pressed joint, never a screen-wide exposure shift.
   vec2 panelUV=world.zy;
   float millCoord=12.*panelUV.y+.6*sheet.g;
   float millCut=1.-smoothstep(.18,.63,fwidth(millCoord));
   float mill=sin(millCoord*6.2831853)*millCut;
   float wear=smoothstep(.26,.82,sheet.r);
   float edge=0.;
   if(ledger){
     // Wosy main_service_ledger uses the bounded service spans below.
     float seam=min(min(abs(world.z+8.68),abs(world.z+6.85)),min(abs(world.z+4.96),abs(world.z+2.24)));
     edge=1.-smoothstep(.008,.026+fwidth(world.z),seam);
   }
   col*=1.+.22*(wear-.49)+.036*mill-.22*edge;
   if(hatchPlate)col*=mix(vec3(.96,.99,1.01),vec3(1.10,1.025,.92),wear*.67);
 }
 vec3 energy=col*(ambient+lamp*direct*shadow*1.44)+max(directMetal*spec,sunFinish)*shadow*lamp;
 if(abs(material.y-${n(126)})<${n(127)}){
   // Recessed horizontal louvers. Fade to the original surface at coarse footprints.
   float footprint=(abs(worldDx.y)+abs(worldDy.y))/${n(128)};
   float fade=1.-smoothstep(${n(130)},${n(131)},footprint);
   float slat=1.-smoothstep(.12,.42,abs(fract(world.y/${n(128)})-.5));
   energy*=mix(1.,mix(${n(129)},1.,slat),fade);
 }
 if(scratchable&&cuts.z>.0&&shadow>.04&&direct>.08){
   vec3 H=normalize(sunDir+normalize(eye-world));
   float streak=pow(max(dot(optical,H),0.),37.);
   energy+=lamp*shadow*direct*streak*cuts.z*.19;
 }

 bool servicePlate=metalFinish==1;
 bool sheetSeam=metalFinish==2;
 bool networkAlloy=metalFinish==3;
 // Bare metals only: existing discrete Wosy alloy recipes and plain exposed
 // rails. Blankets, solar glass, suit and painted panels use the original path.
 bool bareRail=abs(material.y-.6205)<.00012;
 bool transferAlloy=abs(material.y-.71925)<.00008;
 if (shadow>.04&&direct>.12&&eva==1&&!suit&&!solar&&!foil
     &&(bareRail||transferAlloy||networkAlloy||servicePlate||sheetSeam)){
   vec3 viewToEye=normalize(eye-world);
   vec3 halfVector=normalize(viewToEye+sunDir);
   float nv=max(0.,dot(n,viewToEye));
   float sheetGrain=smoothstep(.19,.81,sheet.r);
   vec3 reflectionNormal=servicePlate?normalize(n+vec3(0.,.021*(sheetGrain-.5),.052*(sheet.r-.5))):n;
   float nh=dot(reflectionNormal,halfVector);
   // Reuse the atlas grain. The finite highlight has a narrow peak and a
   // softer sun shoulder, both attached to the reflecting face, not the screen.
   if (nh>.67&&nv>.04) {
     float grind=smoothstep(.24,.84,sheet.r);
     vec3 axis=bareRail?vec3(1.,0.,0.):vec3(0.,1.,0.);
     vec3 tangent=axis-n*dot(n,axis);
     tangent=normalize(tangent+cross(n,axis)*.02+vec3(.0001));
     float across=dot(halfVector,tangent),along=dot(halfVector,cross(n,tangent));
     float tangentLobe=across*across*mix(25.,55.,grind)+along*along*mix(16.,31.,grind);
     float shoulder=1./(1.+tangentLobe);
     float core=shoulder*shoulder*shoulder;
     float fade=smoothstep(.74,.86,nh)*smoothstep(.04,.23,nv);
     float fresnel=1.+(1.-nv)*(1.-nv)*.26;
     float tint=transferAlloy?.95:bareRail?1.21:.89;
     if(servicePlate||sheetSeam){
       // Existing grain only: steel atlas is already resident on the plate.
       // Broad satin reflection has a higher floor near the finite sun lobe,
       // unlike painted armor. Keep its highlight below clip even head-on.
       float delta=max(0.,1.-nh);
       float broad=1./(1.+delta*31.);
       float shiftedGrain=.72+.28*grind;
       float reflection=servicePlate?.89*pow(broad,1.32)+.33*pow(shoulder,2.) :
          .50*broad*broad+.44*core;
       vec3 addLight=vec3(.98,.94,.87)*shadow*sqrt(direct)*reflection*shiftedGrain*
         smoothstep(.78,.95,nh)*smoothstep(.13,.52,nv);
       // Use an HDR headroom knee, not a clip or a white fill.
       energy+=addLight*max(vec3(.15),vec3(1.)-energy)*1.32;
       if(servicePlate) {
         // The rolled service band is spaced on the Wosy ledgers rather than
         // tiled across every blanket. Wear bakes into color only at sunlight.
         float formed=min(min(abs(world.z+8.68),abs(world.z+6.85)),
                          min(abs(world.z+4.96),abs(world.z+2.24)));
         float closure=1.-smoothstep(.006,.021+fwidth(world.z),formed);
         energy*=1.-.14*closure*shadow;
       }
       tint=0.;
     }
     energy+=vec3(1.,.94,.86)*shadow*sqrt(direct)*fresnel*tint*fade
       *(.53*core+.145*shoulder*shoulder)*mix(.79,1.08,grind);
   }
 }

 if(finishPanel&&lightingUpgrade==1){
   vec3 V=normalize(eye-world),reflected=reflect(-V,n),planet=normalize(earthLighting.xyz);
   float distributed=smoothstep(-.42,.65,dot(planet,reflected))*earthPhase(planet);
   float finishMask=smoothstep(.26,.80,sheet.r);
   float edge=1.-max(dot(n,V),0.); edge*=edge;
   float roughTangent=smoothstep(.19,.84,dot(reflected,sunDir));
   float chroma=hatchRim?.15:ledger?.089:.112;
   // Very broad rough reflected Earth and finite-lobe Sun contrast, on top of
   // the original calibrated diffuse coat. No sharp mirror or white wash.
   energy+=vec3(.043,.094,.16)*(chroma*8.0)*distributed*(.59+.41*finishMask)*(.80+.20*edge);
   energy+=lamp*shadow*direct*roughTangent*(hatchRim?.101:.075)*(.62+.38*finishMask);
 }
 if(lightingUpgrade==1&&layer==1.)energy+=earthMetal(n,eye-world,min(metal,1.));
 if(gripContact.w>0.){
   // Profile-local contact occlusion on the bar. Existing station shadows
   // remain authoritative for projected structures; no new render pass.
   vec3 d=world-gripContact.xyz;
   if(abs(d.x-.023)<.068&&abs(d.z)<.088&&d.y>-.025&&d.y<.115){
     float across=1.-smoothstep(.035,.068,abs(d.x-.023));
     float surface=1.-smoothstep(.0007,.0045,abs(dot(d.yz,d.yz)-gripRadius*gripRadius));
     float cover=smoothstep(-.025,.045,d.y)*(1.-smoothstep(.037,.088,abs(d.z)));
     energy*=1.-.46*gripContact.w*surface*across*cover;
   }
 }
 bool inPort=false;
 if(practicalLighting){
   vec2 warm=servicePractical(world,n,eye-world,roughness,inPort);
   energy+=col*vec3(1.34,.55,.22)*warm.x+vec3(.90,.41,.14)*metal*warm.y;
 }
 if(material.x>1.)energy+=(material.x-1.)*col*vec3(1.24,.66,.28)*(inPort?.18:1.);
 // Bright radiator faces / protected aperture backs re-radiate the
 // current Earth hemisphere. Neither night nor the zenith gets a rim light.
 if(metalFinish==4&&lightingUpgrade==1){
   vec3 earthDirection=normalize(earthLighting.xyz);
   float horizon=dot(n,earthDirection);
   float radius=clamp(earthLighting.w,0.,1.);
   // A finite planetary disk still illuminates some of a near-limb face
   // whose normal misses its centre. No illumination beyond its limb.
   float litDisk=smoothstep(-radius,.54,horizon);
   float normalFlux=max(0.,horizon+.88*radius)/max(1.,1.+.4*radius);
   float bounce=min(.26,litDisk*.57+normalFlux*.68)*earthPhase(earthDirection);
   energy+=col*bounce*vec3(.90,1.02,1.20);
 }
 // Authored rolled frame and stainless shoulders. Machining grooves elongate
 // the reflection along their machining direction; no extra texture lookup.
 if((metalFinish==5||servicePlate)&&lightingUpgrade==1&&direct>.10&&shadow>.04){
   vec3 V=normalize(eye-world);
   vec3 H=normalize(V+sunDir);
   float product=dot(n,H);
   if(product>.75){
     float wear=smoothstep(.27,.82,sheet.r);
     float parallel=dot(H,vec3(0.,-n.z,n.y));
     float perp2=max(0.,1.-product*product-parallel*parallel);
     float rough=servicePlate?mix(9.,17.,wear):mix(13.,33.,wear);
     float ellipsoid=1./(1.+rough*perp2+rough*.37*parallel*parallel);
     float fresnel=.52+.42*pow(1.-max(0.,dot(n,V)),3.);
     float peak=servicePlate?1.21:2.18;
     // High-frequency tooling along a warm rolled sheet, attenuated by
     // footprint so distant station approaches do not develop moire bands.
     float brushCoord=34.*world.y+.8*sheet.r;
     float tool=cos(6.2831853*brushCoord);
     float bandStrength=1.-smoothstep(.12,.54,34.*(abs(worldDx.y)+abs(worldDy.y)));
     float brushFinish=1.+.33*tool*bandStrength*mix(.54,1.,wear);
     // Finite directly irradiated microfacet lobe only. Leave paint and
     // ambient unchanged; this shoulder is localized on the actual surface.
     vec3 reflection=vec3(1.,.93,.84)*direct*shadow*fresnel*peak*
       ellipsoid*ellipsoid*smoothstep(.75,.93,product)*brushFinish;
     energy+=max(vec3(.24),vec3(1.24)-energy)*reflection;
   }
 }
 if(emitter) energy+=col*.53;
 return pow(max(vec3(0.),energy/(energy*.48+vec3(.85))),vec3(.79));
}
`;
};
const fs = (sun,material)=>`#version 300 es
precision highp float;
in vec3 surface;
in vec3 world;
in vec2 material;
flat in int metalFinish;
flat in int cargoCollar;
in vec3 fittedNormal;
in vec2 armUV;
out vec4 pix;
${view}
${exteriorMaterial(sun,material)}
${targetSurface}
vec3 interactionLight(vec3 lit,vec3 n){
 float rim=1.-abs(dot(n,normalize(eye-world)));
 return mix(lit,vec3(.17,.93,.86),.30+.60*rim*rim);
}
vec3 equipmentLight(vec3 lit,vec3 n,vec3 worldDx,vec3 worldDy){
 if(!equipmentSurface())return lit;
 vec3 highlighted=interactionLight(lit,n);
 if(equipmentRailCue==0)return highlighted;
 // Keep the cue between the glove and plaque, on the camera-facing tube's upper projection.
 float across=abs(world.x-mix(equipmentLow.x,equipmentHigh.x,.582));
 vec3 p=toEye(world);
 vec3 axis=toEye(vec3(world.x,mix(equipmentLow.yz,equipmentHigh.yz,.5)));
 if(axis.z>=-.05||p.z>=-.05)return highlighted;
 // Compare to the projected axis at the same depth, rather than painting around the cylinder by world height.
 float lift=p.y-axis.y*(p.z/axis.z);
 float radius=.5*min(equipmentHigh.y-equipmentLow.y,equipmentHigh.z-equipmentLow.z);
 float tip=.70*radius-.36*across;
 float aaX=clamp(abs(worldDx.x)+abs(worldDy.x),.002,.012);
 float aaY=clamp(length(worldDx.yz)+length(worldDy.yz)+.36*aaX,.002,.012);
 float ends=1.-smoothstep(.068,.068+aaX,across);
 float stroke=1.-smoothstep(.007,.007+aaY,abs(lift-tip));
 // Leave the keyboard strip clear; the visible metal is still selectable when the cue is cropped.
 float aboveControls=smoothstep(-.86,-.83,p.y*optics.y/-p.z);
 return mix(highlighted,vec3(.85,1.,.94),.94*ends*stroke*aboveControls);
}
void main(){
 vec3 worldDx=dFdx(world),worldDy=dFdy(world);
 vec3 normal=normalize(cross(worldDx,worldDy));
 if(eva==1){
   if(material.y>=1.098){
     int address=int(round((material.y-1.10)*100.))+1;
     vec3 idle=vec3(.15,.23,.24);
     vec3 litLens=address<=2?vec3(1.,.57,.14):address==5?vec3(1.0,.63,.28):address==4?vec3(.40,.81,1.):vec3(.43,.89,.90);
     if(address==4){
      pix=vec4(idle,1.);return;
     }
     // The plate is a navigation waypoint, not a competing button when its rail is selectable.
     bool railActionCue=equipmentRailCue!=0&&equipmentRailCue==address;
     pix=vec4(address==routeLens&&!railActionCue?mix(litLens,vec3(.84,1.,.90),routeReach?.48:.0):idle,1.);return;
   }
   if(dot(fittedNormal,fittedNormal)>.2)normal=normalize(fittedNormal);
   if(dot(normal,eye-world)<0.)normal=-normal;
   vec3 lit=equipmentLight(sunColor(normal,worldDx,worldDy),normal,worldDx,worldDy);
   // 4202 is the existing metal front actuation plate, not its route
   // lens, cyan indicator strip, or the surrounding recessed housing.
   // Match only its physical face inside the original Wosy hit range.
   bool fillPlate=cargoReady==4202&&abs(material.y-.64)<.0002&&
       all(greaterThanEqual(world,vec3(1.045,-.385,-4.888)))&&
       all(lessThanEqual(world,vec3(1.455,-.215,-4.879)));
   if(fillPlate||(cargoCollar==1&&cargoReady==4201))lit=interactionLight(lit,normal);
   pix=vec4(lit,1.);return;
 }
 float overhead=smoothstep(-1.2,1.52,world.y);
 float local=smoothstep(.0,1.,.65+.35*cos((world.z+9.4)*3.53));
 float amber=exp(-.76*dot(world-vec3(.85,-.23,-2.2),world-vec3(.85,-.23,-2.2)));
 float west=smoothstep(-.3,2.0,world.x);
 vec3 light=vec3(.35,.46,.51)+vec3(.28,.34,.36)*(overhead*.48+local*.42)+vec3(.34,.30,.19)*amber+vec3(.06,.19,.24)*west;
 float angle=abs(dot(normal,normalize(vec3(.34,.83,-.24))));
 float haze=smoothstep(4.,14.,distance(world,eye));
 vec3 col=surface*(light+.18*angle)*material.x+surface*material.y*.64;
 col=mix(col,vec3(.056,.115,.137),haze*.37);
 pix=vec4(equipmentLight(pow(clamp(col,0.,1.),vec3(.79)),normal,worldDx,worldDy),1.);
}`;
const svs=`#version 300 es
out vec2 screen;
void main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));screen=p*2.-1.;gl_Position=vec4(screen,.9999,1.);}
`;
const sfs=(sun,profile)=>`#version 300 es
precision highp float;
in vec2 screen;
out vec4 pix;
uniform int eva;
uniform int photo;
uniform sampler2D earthMap;
${view}
${sun}
${exteriorSky(profile)}
uniform int upgradedSky;
uniform vec4 orbitCenter;
float hash(vec2 p){return fract(sin(dot(p,vec2(157.1,113.7)))*43758.5453);}
float noise(vec2 p){vec2 q=floor(p),u=fract(p);u=u*u*(3.-2.*u);return mix(mix(hash(q),hash(q+vec2(1,0)),u.x),mix(hash(q+vec2(0,1)),hash(q+vec2(1,1)),u.x),u.y);}
void main(){
 vec3 p=normalize(vec3(screen/optics,-1.));
 p.xy=vec2(roll.x*p.x-roll.y*p.y,roll.y*p.x+roll.x*p.y);
 vec3 q=vec3(p.x,basis.z*p.y-basis.w*p.z,basis.w*p.y+basis.z*p.z);
 vec3 ray=vec3(basis.x*q.x-basis.y*q.z,q.y,basis.y*q.x+basis.x*q.z);
 // Magnitudes concentrated below the helmet's daylight exposure.
 vec2 st=vec2(atan(ray.x,-ray.z),asin(ray.y))*118.;
 vec2 stCell=floor(st);
 float occupancy=hash(stCell+13.1);
 vec3 color=vec3(.0018,.0025,.0040)+vec3(.0011,.0017,.0027)*max(0.,-ray.y);
 if(occupancy>.987){
   vec2 center=.23+.54*vec2(hash(stCell+vec2(4.2,71.8)),hash(stCell+vec2(57.1,5.4)));
   vec2 displacement=fract(st)-center;
   float magnitude=hash(stCell+97.1);
   float radius=.052+.104*magnitude*magnitude;
   float psf=exp(-dot(displacement,displacement)/(radius*radius));
   vec3 spectrum=mix(vec3(1.,.81,.64),vec3(.66,.82,1.),hash(stCell+49.7));
   color+=spectrum*psf*(.050+.62*pow(magnitude,3.));
 }
 if(eva==1&&upgradedSky==1){
   vec3 stars=starReady==1?color*.81+orbitalStars(ray):color;
   pix=vec4(orbitalExterior(ray,stars,orbitCenter.xyz,orbitCenter.w),1.);return;
 }
 if(eva==1){
   vec3 planet=normalize(vec3(.64,-1.11,-.48));
   float arc=dot(planet,ray);
   float edge=.605;
   float arcPixel=max(fwidth(arc),.00009);
   float surfaceVisible=smoothstep(edge-arcPixel*.65,edge+arcPixel*.65,arc);
   // Exponential slant-column falloff outside the photographic limb.
   float atmosphere=exp(-max(0.,edge-arc)*780.);
   vec3 air=vec3(.075,.33,.82);
   color=mix(color,air*.63,atmosphere*.66);
   if(arc>=edge-arcPixel){
     float dist=arc-sqrt(max(0.,arc*arc-edge*edge));
     vec3 n=normalize(dist*ray-planet);
     vec3 orb=vec3(.56*n.x-.8285*n.y,.8285*n.x+.56*n.y,n.z);
     vec2 geo=vec2(atan(orb.x,-orb.z)*.15915494+.46,acos(clamp(orb.y,-1.,1.))*.31830989);
     vec3 albedo=photo==1?texture(earthMap,geo).rgb:vec3(.055,.205,.37);
     float density=dot(albedo,vec3(.2126,.7152,.0722));
     float neutrality=1.-(max(albedo.r,max(albedo.g,albedo.b))-min(albedo.r,min(albedo.g,albedo.b)));
     float cloud=smoothstep(.30,.78,density)*smoothstep(.62,.96,neutrality);
     // The VIIRS composite already includes real clouds. Grade the water and
     // weather separately rather than superimposing uncorrelated cloud noise.
     vec3 water=albedo*vec3(.56,.85,1.13);
     vec3 weather=clamp((albedo-vec3(.035))*vec3(1.04,1.04,1.06)+.045,0.,1.);
     vec3 day=mix(water,weather,cloud);
     vec3 lightDir=normalize(vec3(.43,.61,.66));
     float solar=smoothstep(-.10,.70,dot(n,lightDir));
     float facing=max(0.,dot(n,-ray));
     float inner=exp(-facing*7.)*.60;
     float glint=pow(max(0.,dot(reflect(-lightDir,n),-ray)),38.)*(1.-cloud)*.040;
     day=day*(.64+.36*solar)+glint*vec3(.56,.72,1.);
     color=mix(color,mix(day,air,inner),surfaceVisible);
   }
   pix=vec4(color,1.);return;
 }
 vec3 up=normalize(vec3(.70,-.32,-.57));
 float arc=dot(up,ray);
 if(arc>.929){
  float radial=sqrt(max(0.,(1.-arc)/.071));
  vec2 geo=vec2(ray.x,ray.y)*25.+vec2(ray.z*12.,0.);
  float land=noise(geo*.49)*.68+noise(geo*1.56)*.23+noise(geo*3.3)*.09;
  float storm=noise(geo*vec2(1.,4.)+.66*noise(geo.yy*4.))*noise(geo*.49+8.);
  vec3 soil=mix(vec3(.20,.49,.55),vec3(.36,.57,.33),smoothstep(.51,.61,land));
  color=mix(vec3(.08,.30,.49),soil,.66);
  color=mix(color,vec3(.64,.80,.90),smoothstep(.25,.61,storm)*.85);
  float rim=smoothstep(.76,1.,radial);
  color=mix(color*.88,vec3(.40,.71,.89),rim*.68);
 }else if(arc>.916){color+=vec3(.07,.22,.37)*smoothstep(.916,.929,arc)*.61;}
 pix=vec4(color,1.);
}
`;
// Reproject the static planet only when the helmet turns or the canvas
// changes size. Most thrust frames keep the same view direction.
const skyCopyFS=`#version 300 es
precision mediump float;
in vec2 screen;
uniform sampler2D backdrop;
out vec4 pix;
void main(){pix=texture(backdrop,screen*.5+.5);}
`;
function program(a,b) {
 const p=gl.createProgram();
 for(const [type,source] of [[gl.VERTEX_SHADER,a],[gl.FRAGMENT_SHADER,b]]) {
  const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);
  if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
  gl.attachShader(p,s);gl.deleteShader(s);
 }
 gl.linkProgram(p);
 if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
 return {p, equipmentId:gl.getUniformLocation(p,"equipmentId"), equipmentRailCue:gl.getUniformLocation(p,"equipmentRailCue"), equipmentSurfaceEpsilon:gl.getUniformLocation(p,"equipmentSurfaceEpsilon"), equipmentSurfaceTags:gl.getUniformLocation(p,"equipmentSurfaceTags"), equipmentLow:gl.getUniformLocation(p,"equipmentLow"), equipmentHigh:gl.getUniformLocation(p,"equipmentHigh"), depthClip:gl.getUniformLocation(p,"depthClip"), eye:gl.getUniformLocation(p,"eye"), basis:gl.getUniformLocation(p,"basis"), optics:gl.getUniformLocation(p,"optics"), roll:gl.getUniformLocation(p,"roll"), eva:gl.getUniformLocation(p,"eva"), photo:gl.getUniformLocation(p,"photo"), earth:gl.getUniformLocation(p,"earthMap"),starMap:gl.getUniformLocation(p,"starMap"),anchorMap:gl.getUniformLocation(p,"anchorMap"),starReady:gl.getUniformLocation(p,"starReady"),moonMap:gl.getUniformLocation(p,"moonMap"),moonReady:gl.getUniformLocation(p,"moonReady"),upgradedSky:gl.getUniformLocation(p,"upgradedSky"),orbitCenter:gl.getUniformLocation(p,"orbitCenter"),earthAngle:gl.getUniformLocation(p,"earthAngle"), backdrop:gl.getUniformLocation(p,"backdrop"), sunMap:gl.getUniformLocation(p,"sunMap"),armPose:gl.getUniformLocation(p,"armPose"),armSurfaceReady:gl.getUniformLocation(p,"armSurfaceReady"),panelStampReady:gl.getUniformLocation(p,"panelStampReady"),pressureStampReady:gl.getUniformLocation(p,"pressureStampReady"),fasciaStampReady:gl.getUniformLocation(p,"fasciaStampReady"), hullCoatReady:gl.getUniformLocation(p,"hullCoatReady"), stationFinish:gl.getUniformLocation(p,"stationFinish"), renderFraction:gl.getUniformLocation(p,"renderFraction"),rackLightMask:gl.getUniformLocation(p,"rackLightMask"),surfaceTile:gl.getUniformLocation(p,"surfaceTile"), routeLens:gl.getUniformLocation(p,"routeLens"),cargoReady:gl.getUniformLocation(p,"cargoReady"), routeReach:gl.getUniformLocation(p,"routeReach"), detailedShadow:gl.getUniformLocation(p,"detailedShadow"),lightingUpgrade:gl.getUniformLocation(p,"lightingUpgrade"),practicalLighting:gl.getUniformLocation(p,"practicalLighting"),earthLighting:gl.getUniformLocation(p,"earthLighting"),gripContact:gl.getUniformLocation(p,"gripContact"),gripRadius:gl.getUniformLocation(p,"gripRadius")};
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
 const nativeMotion=[0,1,2].map(lane=>{
  const field=sceneRender.uploadMotion(kind,lane);
  return field<0?NaN:engine.scenery_motion(field);
 });
 const receipt=(lane,bufferReady=0)=>sceneRender.uploadReceipt(n,ne,kind,base,start,bufferReady,lane,...nativeMotion);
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
let skyFbo,skyTexture,sceneRender;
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
function togglePausedView(){
 if(!engine?.camera_pause_toggle(!!apolloBody,frame?.[15]===1,menuPaused()))return;
 hideZoom();applyLens(engine.interface_lens(0,0),false);
 clearDriftProjection();invalidatePresentedPick();invalidate(3);hud();
}
function gesture(command,value=0,now=performance.now()){
 const packet=engine?.camera_gesture_effects(command,value,now)??0;
 if(packet&1){
  if(packet&2)hideZoom();
  applyLens(engine.interface_lens(0,0),!!(packet&4));
  if(packet&8)hud();
  clearDriftProjection();invalidatePresentedPick();invalidate();
 }
 return packet>>4;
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
  const draw=await initRelayDebris(gl,program,view,new URL("./relay-debris.d177323c7df79a78.mesh",import.meta.url),relayPartsPolicy.decodeDebris,{reload:!!(packet&2),deadline:menuPolicy.relay_asset_deadline()});
  if(flightFailed())return;
  if(typeof draw!=="function"||gl.isContextLost())throw Error("Relay renderer unavailable");
  relaySparks=initRelaySparks(gl,program,view,sceneRender.spark,sceneRender.sparkCount);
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
function prepareHologramInterface(){
 if(!menuPolicy)return;
 const packet=readMenu();bindMenu(packet);
 if(!hologramControls)return;
 const {width,height,safe}=visorCanvasBounds();
 const panelPlan=menuPolicy.interface_panel(packet.state),show=!!(panelPlan&1),withPanel=!!(panelPlan&2);
 const held=visorDisplay(width,height,false)&7;
 const box=canvas.getBoundingClientRect();
 const items=[],precision=menuPolicy.menu_dom_precision();
 const position=(node,r)=>{
  for(const [key,value] of [["left",menuPolicy.menu_dom_coordinate(1,box.left,r[0])],["top",menuPolicy.menu_dom_coordinate(1,box.top,r[1])],["width",r[2]],["height",r[3]]]){
   const formatted=value.toFixed(precision)+"px";if(node.style[key]!==formatted)node.style[key]=formatted;
  }
 };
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
  gl.uniform1i(o.eva,Number(eva));gl.uniform1f(o.renderFraction,fraction);gl.uniform2fv(o.roll,roll);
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
 const colorCount=sceneRender.colorStep(-1,passes,Number(appleVisible),Number(Boolean(body)),0,pick);
 for(let slot=0;slot<colorCount;slot++){
  switch(sceneRender.colorStep(slot,passes,Number(appleVisible),Number(Boolean(body)),Number(Boolean(powerPart)),pick)){
   case 1:{
    meshes(scene,eva,hullView,stationView);
    break;
   }
   case 2:{
    if(introHeld){
     if(relayPartsPolicy.plaqueDismissal(thirdPerson,...pose.subarray(0,5),...wallView)){
      dismissWosyIntro();
     }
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
    break;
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
    suitOptions={camera:(suit.flags&1)?{eye:suit.eye,yaw:camera.yaw,pitch:camera.pitch}:camera,optics,thirdPerson:!!(suit.flags&2),cameraTransfer:!!(suit.flags&4),roll,sunDirection:orbitalSun,contact:grip,stationSun:!!(passes&512),earthLighting:(passes&1024)?orbit.center:null,shadowDetail:detailed,renderFraction:fraction,depthClip};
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
    if(!glow){engine.reentry_shell();glow=reentryGlow(gl,entryMesh,sceneRender.drawRecords(0,entryMesh.length));}
    engine.reentry_visual();
    glow(entrySample,renderBasis,optics,roll);
    break;
   }
  }
 }
 let inkPasses=0;
 for(let slot=0,count=sceneRender.overlayStep(-1,0);slot<count;slot++){
  switch(sceneRender.overlayStep(slot,inkPasses)){
   case 1:
    driftPolicy?.step(bind,depthClip,pointerPolicy.projected_raster(w,canvas.clientWidth),
      active,canPlay(),stationView,document.hidden,pose[9],tracked,performance.now(),frame);
    break;
   case 2:inkPasses=startup.flight_ink_passes(menuPaused(),!!inkState);break;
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
 }
 const shown=pickSlots[sceneRender.frame(1,w,h,gl.isContextLost())];
 if(shown){
  shown.rect=canvas.getBoundingClientRect();
  lastPickCamera=shown;pickFrame=shown.equipment;
 }else invalidatePresentedPick();
 return Boolean(backing&2);
}
function createVisorArtTransport(getPolicy,controlInk){
 let vertices,numeric,readLabel;const decoder=new TextDecoder();
 const imports={visor_art_view:{
  label(pointer,length){readLabel=decoder.decode(new Uint8Array(getPolicy().memory.buffer,pointer,length));},
  vertex(...v){vertices.push(...v);},
  number(i,a,b,c,d,e){numeric(a,b,c,d,e,i);}
 }};
 function label(i){readLabel="";getPolicy().visor_art_chapter(i);return readLabel;}
 function receive(fn,args,sink){numeric=sink;try{getPolicy()[fn](...args);}finally{numeric=null;}}
 function row(fn,...args){let out;receive(fn,args,(a,b,c,d,e)=>{out=[a,b,c,d,e];});return out;}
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
   vertices=[];
   getPolicy().visor_boot_mesh(w,h,safe.left,safe.right,safe.top,safe.bottom,panels.length,...(panels[0]??[0,0,0,0]),...(panels[1]??[0,0,0,0]));
   const out=new Float32Array(vertices);vertices=null;return out;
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
  compose(d,{marker:m,target:t,warning:a},emit){
   receive("visor_art_compose",[d.width,d.height,d.alertW,d.alertH,...d.route,...d.status,
    m?.on,m?.x??0,m?.y??0,m?.aim,t?.on,t?.x,t?.y,t?.edge,!!a,a?.x??0,a?.y??0,a?.angle??0],emit);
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
function dispatchCoast(request,repeated=false){
 if(!menuPolicy||!engine)return;
 engine.hud_view();
 const command=menuPolicy.coast_command(request,+active,+(canPlay()&&!menuPaused()),
   hudRow[22],engine.kit_status(),engine.input_status(),+repeated);
 if(command)engine.input_action(command);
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
const timingTrace=createFlightTraceTransport(()=>startup,()=>frame);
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
function animate(t){
 if(flightFailed())return;
 requestAnimationFrame(animate);
 const period=frameClock(0,t);
 appleElapsed=startup.flight_elapsed_frame(t,active,document.hidden);
 engine.quality_adapt(period,Number(active),Number(nativeQuality),Number(rasterSoftware));
 relayAudio.setActive(Boolean(frameGate(Number(active),Number(canPlay()),Number(!document.hidden))&2));
 if(flightSession(14,0,0,0)===1)engine.field_begin(appleElapsed);
 const ticks=flightSession(11,0,Number(active),Number(menuPaused()));
 const alpha=engine.frame_input_alpha(period,ticks);
 if(frameGate(Number(active),Number(canPlay()),0)&1)gesture(7,0,t);
 updateWosyLaunch(t);
 const moving=engine.frame_camera_step(frameGate(active,canPlay(),!document.hidden),period,reducedCameraMotion.matches);
 if(engine.input_status()&8)hud();
 const changed=relayPartsPolicy.updateEphemera(active,canPlay(),frame?.[15]??0,engine.kit_status());
 const effects=relayPartsPolicy.ephemera;relayPose=effects.rock;relayFx=effects.sparks;
 soundFeed.sample();
 wosyWall?.poll();
 sceneRender.motion(moving,changed,active,!!wosyWall?.needsProbe());
 const frameOutput=flightSession(20,0,Number(active),0);
 if(startup.flight_render_frame(frameOutput)){
  try{
   if(startup.flight_presented(frameOutput,render(alpha))){
    requireCleanGpu(gl);
    if(flightSession(17,0,0,0)){clearOpening();publishEntry("running");}
   }
  }catch(error){
   failRequiredAsset(4,error);return;
  }
 }
 updateNetworkHud();updateNetworkVisor();updateNetworkTouch();updateRelayReadiness();
 if(timing)timing(t);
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
 if(source)pointerPolicy.pointer_look(phase(),source-1,e.movementX,e.movementY);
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
function clearPointers(){pointerContacts.clear();stickNodes.forEach(resetStickVisual);invalidatePresentedPick();}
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
 const action=pointerPolicy?.wheel_intent(active,canPlay(),e.metaKey,e.altKey,e.cancelable,e.ctrlKey,e.deltaY,engine?.camera_mode(0)??0);
 if(!action)return;
 e.preventDefault();
 const pixels=pointerPolicy.scroll_pixels(e.deltaY,e.deltaMode,canvas.clientHeight);
 if(action===2)gesture(6,pixels);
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
  if(pointerContacts.moveFree(e)===2&&e.cancelable)e.preventDefault();
  return;
 }
 pointerContacts.moveMouse(e,phase());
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
function applyThumb(zone,width,x,y,cssX,cssY){
 const node=stickNodes[zone];
 node.style.setProperty("--stick-x",`${cssX}px`);
 node.style.setProperty("--stick-y",`${cssY}px`);
 engine.input_stick(zone,width,x,y);
}
stickNodes.forEach((node,zone)=>{
 const listen=(kind,e)=>pointerPolicy?.thumb_input(kind,zone,e.pointerId,e.pointerType==="touch",active,canPlay(),innerWidth,e.clientX,e.clientY);
 node.addEventListener("pointerdown",e=>{if(listen(2,e))node.setPointerCapture(e.pointerId);});
 node.addEventListener("pointermove",e=>listen(3,e));
 for(const type of ["pointerup","pointercancel","lostpointercapture"])node.addEventListener(type,e=>{
  if(listen(4,e)){resetStickVisual(node);engine.input_release(zone);}
 });
});
window.addEventListener("blur",()=>{releaseDesktopLook();clear();});
document.addEventListener("visibilitychange",()=>{
 const hidden=document.hidden;
 const release=startup?.flight_visibility(hidden)??hidden;
 if(release){releaseDesktopLook();clear();}
 invalidate();
});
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
  case 1:engine.input_key(key,1);break;
  case 2:engine.input_key(key,0);break;
  case 3:if(pointerPolicy.pointer_opener(key,phase()))e.preventDefault();break;
  case 4:dispatchCoast(1,e.repeat);break;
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
function enter(which,preview=false){
 if(flightFailed())return;
 soundFeed.reset();
 missionPolicy?.mission_hud_notice(0,performance.now());
 clearDriftProjection();
 appleElapsed=flightSession(13,0,0,0);
 if(startup.opening_intro(0))dismissWosyIntro();
 hideZoom();applyLens(engine.interface_lens(3,0),false);
 const entry=startup.exercise_entry(which,preview);
 clear();engine.frame_enter_exercise(entry,which);
 activity(1);frameClock(1,performance.now());$("intro").hidden=true;hud();
 if(entry&2)requestRelayAsset();
 return true;
}
$("camera").onclick=togglePausedView;
$("push-off").onclick=()=>secondaryInput(1,hudEffects.secondary);
$("coast").onclick=()=>dispatchCoast(1);
$("reset").onclick=()=>{
 if(flightFailed())return;
 const intent=exerciseRequest?.(1,Number(Boolean(engine)),Number(wosyHome),Number(canPlay()),frame?.[32]??0,frame?.[15]??0)??-1;
 if(intent===-1)return;
 if(intent===-2){
  cancelWosyBoot();enter(1,true);
  engine.opening_attitude(startup.opening_portrait(canvas.clientWidth,canvas.clientHeight));
  holdWosyIntro();
  return;
 }
 enter(intent);
};
function restartExercise(){enter(exerciseRequest(0,1,0,0,frame[32],frame[15]));}
function syncPausePanel(preferred){
 if(menuPolicy)bindMenu(readMenu());
 preferred?.focus();invalidate();
}
function closePause(event){
 if(flightFailed())return;
 engine.interface_command(2);
 pauseDialog.close();$("launch-settings").append(qualityLabel);
 invalidate();
 activity(2);captureEvent(3);frameClock(1,performance.now());canvas.focus({preventScroll:true});hud();
 if(startup.opening_capture(0,event?.isTrusted,event?.pointerType==="touch",finePointer.matches,0))captureDesktopLook();
}
function pauseExercise(){
 missionPolicy?.mission_hud_notice(0,performance.now());
 if(!activity(4))return;
 hideZoom();releaseDesktopLook();
 clearPointers();engine.input_advance(0,2);hud();
 $("pause-settings").append(qualityLabel);
 engine.interface_command(1);
 pauseDialog.showModal();syncPausePanel($("resume"));
}
function sendEscape(kind,e){
 if(flightFailed())return;
 const packet=menuPolicy?.keyboard_escape(kind,e?keyMods(e):0,Number(Boolean(e?.repeat)),
   Number(canPlay()),phase(),Number(active),Number(menuPaused()),engine?.interface_command(0)??0,performance.now())??0;
 if(packet&256)e?.preventDefault();
 const action=packet&255;
 if(action===1){flightSession(4,0,0,0);updateWosyLaunch(performance.now());}
 else if(action===2)pauseExercise();
 else if(action===3)closePause();
 else if(action===4){engine.interface_command(4);syncPausePanel($("pause-options"));}
}
window.addEventListener("keyup",e=>{if(escapeKey(e))sendEscape(1,e);});
window.addEventListener("blur",()=>sendEscape(2));
window.addEventListener("keydown",e=>{if(escapeKey(e))sendEscape(0,e);});
pauseDialog.addEventListener("cancel",e=>sendEscape(4,e));
menuButton.onclick=pauseExercise;
$("resume").onclick=closePause;
$("pause-options").onclick=()=>{if(engine.interface_command(3)===2)syncPausePanel($("pause-back"));};
$("pause-controls").onclick=()=>{if(engine.interface_command(5)===3)syncPausePanel($("pause-back"));};
$("pause-back").onclick=()=>{
 const focus=engine.interface_pause_back();
 if(focus)syncPausePanel($([null,"pause-options","pause-controls"][focus]));
};
$("quality-toggle").onclick=()=>{
 quality.selectedIndex=sceneRender.quality(1,nativeQuality);
 quality.dispatchEvent(new Event("change"));invalidate();
};
$("pause-restart").onclick=()=>{closePause();restartExercise();};
["start","training","reentry"].forEach((name,slot)=>{
 $(name).onclick=e=>{
  if(!startup||!enter(startup.exercise_button(slot)))return;
  if(startup.opening_capture(0,e.isTrusted,e.pointerType==="touch",finePointer.matches,0))captureDesktopLook();
 };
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
 const [response,hints,sessionResponse,menuResponse,soundResponse,markerResponse,flightHudResponse,pointerResponse,warningResponse,spacecraftResponse,spacecraftMeshResponse,relayPartsResponse,contactResponse,driftResponse,apolloHandResponse,meshResponse,visorTextResponse,sceneRenderResponse]=await Promise.all([
  fetch(new URL("./engine.3d52894c446321bd.wasm",import.meta.url)),
  fetch(new URL("./mission.9f08c76261b07991.wasm",import.meta.url)),
  fetch(new URL("./session.235fa5004e26cf09.wasm",import.meta.url)).catch(cause=>{
   throw openingContractError("The WOSY flight session could not be downloaded.",cause);
  }),
  fetch(new URL("./menu.d7ba52202ad606b3.wasm",import.meta.url)),
  fetch(new URL("./audio.dbf37bd1aea7b5e4.wasm",import.meta.url)),
  fetch(new URL("./marker.d20b303f8eccc26a.wasm",import.meta.url)),
  fetch(new URL("./flight_hud.26ea6427bf2f3e4a.wasm",import.meta.url)),
  fetch(new URL("./pointer.305bd9e9aa75dcd5.wasm",import.meta.url)),
  fetch(new URL("./warning.b38056fffe343602.wasm",import.meta.url)),
  fetch(new URL("./spacecraft.e5ee256ddd427f52.wasm",import.meta.url)),
  fetch(new URL("./spacecraft-art.122cdf246e9ee7a0.mesh",import.meta.url)),
  fetch(new URL("./relay_parts.b9dad188ce98e36f.wasm",import.meta.url)),
  fetch(new URL("./contact_layout.3a2127e7038dfedb.wasm",import.meta.url)),
  [()=>null,()=>fetch(new URL("./drift.05f2610094ea0440.wasm",import.meta.url))][openingResource](),
  fetch(new URL("./apollo_hand.c3bc1530d5ff0515.wasm",import.meta.url)),
  fetch(new URL("./turned_mesh.000a90e6a38ce84e.wasm",import.meta.url)),
  fetch(new URL("./visor_text.f38f7cd8f619aaf9.wasm",import.meta.url)),
  fetch(new URL("./render_scene.d4fbe760eeb266c0.wasm",import.meta.url)),
 ]);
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
 ({session:flightSession,frame_clock:frameClock,frame_gate:frameGate,exercise_request:exerciseRequest}=sessionExports);
 openingDebug=flags&2;nativeQuality=!!(flags&4);
 wantsApollo=!!(flags&8);upgradedSky=!!(flags&16);upgradedPractical=!!(flags&32);
 stationFinish=flags>>6&1;
 quality.selectedIndex=Number(nativeQuality);
 flightSession(1,0,Number(wosyHome),0);
 flightSession(15,0,Number(wosyHome),0);
 if(!sceneRenderResponse.ok)throw Error("Scene render policy could not be downloaded.");
 sceneRender=await bindSceneRenderPolicy(await sceneRenderResponse.arrayBuffer(),gl.polygonOffset.bind(gl),rendererLabel);
 const hardware=sceneRender.renderer(rendererLabel.length);rasterSoftware=hardware&1;detailHardware=hardware&2;
 if(!hints.ok)throw Error("Mission HUD could not be downloaded.");
 if(!response.ok)throw Error("The station engine could not be downloaded.");
 const {instance}=await WebAssembly.instantiate(await response.arrayBuffer(),{
  orbital:{
   indexed:uploadIndexed,hands:()=>{},
   avatar_rig(p,n){rigRow=new Float64Array(engine.memory.buffer,p,n);},
   material_art(p,n){if(n!==132)throw Error("Unexpected station material profile");materialArt=new Float64Array(engine.memory.buffer,p,n).slice();},
   star_anchor_input(p,n){new Uint8Array(engine.memory.buffer,p,n).set(anchorInput);},
   star_anchor_upload(p,n,w,h){
    gl.activeTexture(gl.TEXTURE10);gl.bindTexture(gl.TEXTURE_2D,starAnchors);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8UI,w,h,0,gl.RGBA_INTEGER,gl.UNSIGNED_BYTE,new Uint8Array(engine.memory.buffer,p,n));
   },
   // Persistent sky uniforms must survive the later star-atlas allocation.
   sky_art(p,n){if(n!==51)throw Error("Unexpected celestial profile");skyArt=new Float64Array(engine.memory.buffer,p,n).slice();},
   hud_view(p,n){if(n!==23)throw Error("Unexpected HUD projection");ownedHud.set(hudBorrow(p,n));hudRow=ownedHud;},
   render_budget(p,n){if(n!==3)throw Error("Unexpected renderer plan");renderPlan=new Float64Array(engine.memory.buffer,p,n);},
   earth_tiles(p,n){if(n!==19)throw Error("Unexpected globe tile projection");tileRow=new Float64Array(engine.memory.buffer,p,n);},
   entry_shell(p,n){if(n!==6144)throw Error("Unexpected entry shell");entryMesh=new Float32Array(engine.memory.buffer,p,n);},
   entry_visual(p,n){if(n!==14)throw Error("Unexpected entry projection");entrySample=new Float64Array(engine.memory.buffer,p,n);},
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
 const hintModule=await WebAssembly.instantiate(await hints.arrayBuffer(),{mission_scene:engine,mission_view:{
  mission_prompt(p,n){
   if(n!==9)throw Error("Unexpected mission prompt");
   missionRows=new Float64Array(missionPolicy.memory.buffer,p,n);
  },
  mission_copy:missionTextSpan,
  mission_metric_text:missionTextSpan,
  mission_touch_copy:missionTextSpan
 }});
 missionPolicy=hintModule.instance.exports;
 missionPolicy._start();
 const controlInk=createControlInkTransport();
 const visorArt=createVisorArtTransport(()=>menuPolicy,controlInk);
 if(!menuResponse.ok)throw Error("Menu presentation could not be downloaded.");
 menuPolicy=(await WebAssembly.instantiate(await menuResponse.arrayBuffer(),{...controlInk.imports,...visorArt.imports,menu_view:{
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
  else if(kind===1)engine.input_pointer(dx,dy,1);
  else engine.input_pointer(dx,dy,0);
 },applyThumb,engine.world_use_ray,(a,b,c,d)=>{viewLanes[0]=a;viewLanes[1]=b;viewLanes[2]=c;viewLanes[3]=d;},(x,y)=>{pickNdc[0]=x;pickNdc[1]=y;});
 syncDesktopHint();
 for(const key of ["camera_advance","camera_scrub","camera_pause_toggle","camera_gesture_effects","interface_command","interface_actions","context_action","interface_lens","mission_message","mission_target","mission_bearing","visor_alert","visor_alert_value","relay_part_descriptor","relay_part_focus","relay_part_take","cooling_latch_action","cooling_fixture_ready","cargo_cycle","cargo_scene","cargo_guidance","cargo_shell","cargo_cycle_action","cargo_compartment","cargo_event","opening_prop","scan_contacts","scan_value","spare_descriptor","world_use_ray","world_pick_blocked","world_pick_target","field_debris_count","field_debris","field_prop","field_focus","field_ready","field_grip","field_begin","field_event","field_event_strength","secondary_input","interception_guidance","power_part","power_reseat","power_action","avatar_object_pose","avatar_object_motion"])if(typeof engine[key]!=="function")throw Error("The station engine is missing "+key+".");
 if(!apolloHandResponse.ok)throw Error("Apollo hand presentation could not be downloaded.");
 const handPolicy=await bindApolloHandPolicy(engine,await apolloHandResponse.arrayBuffer());
 avatarRig=bindAvatarRig(engine,produce=>{rigRow=null;produce();return rigRow;},handPolicy,relayPartsPolicy);engine._start();engine.celestial_profile();engine.material_profile();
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
 cartridgeArt=initCartridgeArt(gl,program,view,turnedMesh,sceneRender.drawRecords(2,turnedMesh.cartridge.length));powerArt=createPowerModuleArt(gl,program,view,turnedMesh);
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
  stars.src=new URL("./nebula.ad5ee595594890d7.jpg",import.meta.url).href;
  const anchors=fetch(new URL("./star-anchors.b0da56c9258da69c.bin",import.meta.url)).then(response=>{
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
 configureShadow();engine.select_deck(1);engine.tick(0,0,0,0);
 const {waitForSuit}=await import("./suit-loading.d852e3c06fb01283.mjs");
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
  apolloModelActive=route===1;apolloBody=body;engine.select_arm(1);invalidate();hud();
 }catch(cause){
  reportOpeningFailure("apollo");
  throw Error("The EVA suit could not load. Reload to try again.",{cause});
 }
 if(wosyHome){
  const {initWosyWall,supportsWosyWall,HTML_IN_CANVAS_ERROR,bindPlaquePolicy}=await import("./wosy-wall-plaque-wosy.76882bf7810dcfa2.mjs");
  const fail=(reason,error)=>{reportOpeningFailure(reason);throw error;};
  if(!supportsWosyWall(canvas,gl)){
   reportOpeningFailure("html-in-canvas");
   throw Error(HTML_IN_CANVAS_ERROR);
  }
  try{
   const response=await fetch(new URL("./plaque.53c46db245f407ce.wasm",import.meta.url));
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
   const prop=await import("./apple-physical.2b4bbcfc570e259d.mjs");
   appleRadius=engine.opening_prop(0,7);
   apple=await prop.initApple(gl,program,view,appleRadius,relayPartsPolicy);
  }catch(cause){throw Error("The opening apple could not load. Reload to try again.",{cause});}
 }
 if(flightFailed())throw requiredAssetFailure;
 $("start").disabled=false;$("training").disabled=false;$("reentry").disabled=false;
 const which=flightSession(16,0,0,0);
 if(which){
  flightSession(9,0,Number(wosyHome),0);reflectPhase();enter(which,true);
  // Turn the astronaut's real initial view toward the near-spawn wall.
  // Zero simulation time and no thrust: position and momentum are unchanged.
  engine.opening_attitude(startup.opening_portrait(canvas.clientWidth,canvas.clientHeight));
  holdWosyIntro();
  plaqueSummary.hidden=false;
  hud();
 }
 for(const id of ["start","training","reentry"])$(id)?.addEventListener("click",soundSwitch.activate,{capture:true});
 canvas.addEventListener("pointerdown",event=>{if(startup.audio_contact(menuPaused()))soundSwitch.activate(event);},{capture:true});
 window.addEventListener("blur",()=>relayAudio.setActive(false));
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
