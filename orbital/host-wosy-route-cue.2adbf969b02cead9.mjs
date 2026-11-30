import {borrowRow,presentationPair,pickCoordinates} from "./frame-transport.37310e5f15feedb9.mjs";
import {embeddedEarthPhoto} from "./earth-photographic-fallback.fac0a86b1ebab20c.mjs";
import {nativeDpr} from "./native-raster-boundary.5ff8d9f0b184c127.mjs";
import {createContactInk} from "./contact-ink-cargo-cycle.a78b31290d3fc438.mjs";
import {initCartridgeArt} from "./coolant-cartridge-recessed.dbd48b23b772c7e0.mjs";
import {createHologramControls} from "./hologram-controls-held.baf368832fef3872.mjs";
import {createHologramLayout} from "./hologram-interface-layout.8c82700ca403f556.mjs";
import {createDriftProjection} from "./drift-projection.6445b55859a0f1a8.mjs";
import {createVisorBoot} from "./visor-boot-lidar-wosy.0523edad31f82259.mjs";
import {bindSpacecraftArt} from "./spacecraft-art.838ed79120e36288.mjs";
import {createVisorInstrument} from "./visor-holograph-thin.a432c176f14f24b9.mjs";
import {createRelayReadiness} from "./relay-load.3ea3c616e2029448.mjs";
import {relaySignals,initRelaySparks} from "./relay-effects-continuous.13b0c50badbc49c9.mjs";
import {createPowerModuleArt} from "./power-module-drawing.a3eaa3d946f35b2d.mjs";
import {createSuitAudio} from "./audio_device.932563d6e7e79b01.mjs";
import {createSecondaryAction} from "./secondary_action.24d6157cd6582cac.mjs";
import {bindAudio,bindSwitch} from "./audio_bridge.5eddb097e757e700.mjs";
import {debrisRenderPose,initRelayDebris} from "./field-debris-drawing.ed86f095ce4fcb84.mjs";
import {bindNetworkTouch} from "./network-touch-host.b487c9939f7af518.mjs";
import {screenRay} from "./network-picker.mjs";
import {bindRelayParts} from "./relay-parts-bridge.f91c74726133f43f.mjs";
import {createGameEntry,requestsWosy} from "./game-entry-default-wosy.09426d2c797a1397.mjs";
const gameEntry=createGameEntry(window);
let entryAwaitingFrame=false,wosyWall=null,apple=null,appleElapsed=0,appleInView=null,appleRadius=0,appleWasVisible=false,appleLastDrawAge=-1;
import {createPointerContacts,bindPointerIntent} from "./pointer-intent.bf3ace0307da3ddf.mjs";
import {wheelPixels,magnifiedOptics} from "./visor-camera-gesture-wosy.fc3de754a80953fb.mjs";
import {targetSurface,pickFragment,bindEquipment,equipmentPicker} from "./equipment-pick.56a3198358e42612.mjs";
import {createFlightHud} from "./flight_hud_browser.33969d0fd12f950f.mjs";
let flightHud;
import {reentryGlow} from "./reentry-glow.b934ac302e0ea400.mjs";
import {earthDetail} from "./earth-detail.ec4d1dc5aee98554.mjs";
import {exteriorSky} from "./exterior-sky-airglow.780226e65e797932.mjs";
import {loadApolloBody,loadProceduralSuit} from "./apollo-woven-suit.7cc9ba8ddf17a63a.mjs";
import {bindAvatarRig} from "./rig-wosy-apple-cradle.fe05bf90e7cc06d0.mjs";
let avatarRig,rigRow;
const $ = id => document.getElementById(id);
const canvas = $("view");
const main = canvas.parentElement;
const options=new URLSearchParams(location.search);
const wosyHome=requestsWosy(location.search);
if(wosyHome){
 main.setAttribute("aria-label","Wosy station simulation");
 const fallback=$("intro");
 fallback.querySelector("small").textContent="KESTREL STATION";
 fallback.querySelector("h1").textContent="Wosy";
 fallback.querySelector("p").textContent="A language for agents. Explore the station and its flight systems.";
}
const openingDebug=wosyHome&&options.get("entryDebug")==="1";
let frameReports=[],wallView=null;
const plaqueLink=$("wosy-plaque-link"),plaqueSummary=$("wosy-plaque-summary"),plaqueStart=$("wosy-start-action");
const plaqueControls=$("wosy-controls-action");
const plaqueActions={link:plaqueLink,start:plaqueStart,controls:plaqueControls};
let plaquePolicy=null,describePlaque=null;
const bootAnnouncement=$("wosy-boot-announcement");
let bootRenderer=null,bootFrame=null,bootInk=1;
let drawDrift=null,driftUpdateAt=0,driftCache=0,driftSnapshot=null;
const trackedRow=new Float32Array(8);
const contactRows=[];
let contactInk=null,cartridgeArt=null;
function clearDriftProjection(){driftSnapshot=null;driftCache=0;driftUpdateAt=0;}
let flightSession=null;
const phase=()=>flightSession?.(0,0,0,0)??0;
const phaseName=()=>["ready","starting","playing"][phase()];
const canPlay=()=>phase()===2;
function reflectPhase(){
 main.dataset.wosySession=phaseName();worldVersion++;
}
function beginWosyLaunch(){
 if(phase()!==0)return;
 const reduced=!bootRenderer||matchMedia("(prefers-reduced-motion: reduce)").matches;
 if(flightSession(3,0,Number(active),Number(reduced))!==1)return;
 clear();reflectPhase();
 bootAnnouncement.textContent="Helmet systems starting.";
 engine.hud_view();
 canvas.focus({preventScroll:true});
}
function cancelWosyBoot(){
 flightSession(9,0,Number(wosyHome),0);
 bootFrame=null;bootInk=1;bootAnnouncement.textContent="";
 reflectPhase();
}
function updateWosyLaunch(t){
 const was=phase();
 const helmet=Boolean(apolloBody?.stockEyeSeat&&visual?.length===64&&Number.isFinite(visual[42]));
 const telemetry=Boolean(hudRow?.length===23&&frame?.[15]===1&&Number.isFinite(hudRow[15]));
 const next=flightSession(5,t,Number(active&&!document.hidden),pauseDialog.open?2:Number(helmet&&telemetry));
 const p=flightSession(8,0,0,0), ink=flightSession(10,0,0,0);
 if(p>=0||ink!==bootInk)worldVersion++;
 bootFrame=p>=0?p:null;bootInk=ink;
 if(was===1&&next===2){
  clear();engine.input_advance(0,0);last=t;reflectPhase();dismissWosyIntro();
  bootAnnouncement.textContent="Flight systems online.";
  relayReadiness.request();hud();
 }
}

function dismissWosyIntro(){
 wallView=null;main.removeAttribute("data-wosy-intro");
}
for(const [kind,button] of Object.entries(plaqueActions)){
 for(const type of ["focus","blur","pointerenter","pointerleave"])button.addEventListener(type,()=>worldVersion++);
 let press=null,suppressed=false,grace=0;
 function release(){
  clearTimeout(grace);grace=0;press=null;delete button.dataset.pointerGrip;
 }
 button.addEventListener("pointerdown",event=>{
  release();suppressed=!event.isPrimary||pointerContacts.touchCount()>0;
  if(suppressed||button.hidden)return;
  const guard=wosyWall?.captureGesture(kind);
  if(!guard){suppressed=true;return;}
  press={id:event.pointerId,type:event.pointerType,x:event.clientX,y:event.clientY,guard};
  button.dataset.pointerGrip="1";
 });
 window.addEventListener("pointermove",event=>{
  if(press?.id===event.pointerId&&Math.hypot(event.clientX-press.x,event.clientY-press.y)>8){suppressed=true;release();}
 },true);
 window.addEventListener("pointercancel",event=>{
  if(press?.id===event.pointerId){suppressed=true;release();}
 },true);
 window.addEventListener("pointerup",event=>{
  if(press?.id===event.pointerId)grace=setTimeout(release,280);
 },true);
 button.addEventListener("click",event=>{
  const admitted=!button.hidden&&(press?wosyWall?.stillAligned(kind,press.guard):wosyWall?.hasAdmittedFace(kind));
  const action=plaquePolicy?.wasm.plaque_state(2+Object.keys(plaqueActions).indexOf(kind),Number(active),phase(),Number(admitted),Number(event.detail>0&&suppressed));
  if(!action)event.preventDefault();
  else if(action===2){soundSwitch.activate(event);beginWosyLaunch();if(phase()===1&&finePointer.matches&&(press?.type??event.pointerType)!=="touch")captureDesktopLook();}
  else if(action===3){describePlaque?.();worldVersion++;}
  release();suppressed=false;
 });
}
const openingStatus=$("wosy-opening-status");
function setOpeningFailure(message){
 if(!wosyHome)return;
 openingStatus.textContent=message;
 document.documentElement.dataset.wosyOpening="error";
}
function clearOpening(){
 if(wosyHome)delete document.documentElement.dataset.wosyOpening;
}
let nativeQuality=options.get("quality")==="full";
const wantsApollo=options.get("suit")!=="procedural";
const upgradedSky=options.get("sky")!=="legacy";
const upgradedPractical=options.get("practical")!=="legacy";
const finishOption=options.get("stationFinish");
const stationFinish=finishOption==="legacy"?0:1;
const gl = canvas.getContext("webgl2", {alpha:false, antialias:false, preserveDrawingBuffer:false});
const hardDimensions=gl?gl.getParameter(gl.MAX_VIEWPORT_DIMS):[1,1];
const backingLimit=gl?Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE),gl.getParameter(gl.MAX_RENDERBUFFER_SIZE)):1;
const rendererInfo=gl?.getExtension("WEBGL_debug_renderer_info");
const rendererLabel=rendererInfo?String(gl.getParameter(rendererInfo.UNMASKED_RENDERER_WEBGL)):"";
const rasterSoftware=/swiftshader|llvmpipe|swrast|software|warp|basic render driver/i.test(rendererLabel);
const detailHardware=Boolean(rendererLabel&&!rasterSoftware);
// An infinite far plane preserves the physical station silhouette as it shrinks.
const stockStationDepth=[1,.02],bodyStationDepth=[1,2*.10/2.002];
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
let orbitalSun, skyArt,materialArt;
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
vec3 sunColor(vec3 n,vec3 worldDx,vec3 worldDy){
 bool steel=material.y>.56 && material.y<.69;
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
 if(equipmentId!=2&&equipmentId!=3)return highlighted;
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
     bool railActionCue=address>=1&&address<=2&&equipmentId==address+1;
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
 return {p, equipmentId:gl.getUniformLocation(p,"equipmentId"), equipmentLow:gl.getUniformLocation(p,"equipmentLow"), equipmentHigh:gl.getUniformLocation(p,"equipmentHigh"), depthClip:gl.getUniformLocation(p,"depthClip"), eye:gl.getUniformLocation(p,"eye"), basis:gl.getUniformLocation(p,"basis"), optics:gl.getUniformLocation(p,"optics"), roll:gl.getUniformLocation(p,"roll"), eva:gl.getUniformLocation(p,"eva"), photo:gl.getUniformLocation(p,"photo"), earth:gl.getUniformLocation(p,"earthMap"),starMap:gl.getUniformLocation(p,"starMap"),starReady:gl.getUniformLocation(p,"starReady"),moonMap:gl.getUniformLocation(p,"moonMap"),moonReady:gl.getUniformLocation(p,"moonReady"),upgradedSky:gl.getUniformLocation(p,"upgradedSky"),orbitCenter:gl.getUniformLocation(p,"orbitCenter"),earthAngle:gl.getUniformLocation(p,"earthAngle"), backdrop:gl.getUniformLocation(p,"backdrop"), sunMap:gl.getUniformLocation(p,"sunMap"),armPose:gl.getUniformLocation(p,"armPose"),armSurfaceReady:gl.getUniformLocation(p,"armSurfaceReady"),panelStampReady:gl.getUniformLocation(p,"panelStampReady"),pressureStampReady:gl.getUniformLocation(p,"pressureStampReady"),fasciaStampReady:gl.getUniformLocation(p,"fasciaStampReady"), hullCoatReady:gl.getUniformLocation(p,"hullCoatReady"), stationFinish:gl.getUniformLocation(p,"stationFinish"), renderFraction:gl.getUniformLocation(p,"renderFraction"),surfaceTile:gl.getUniformLocation(p,"surfaceTile"), routeLens:gl.getUniformLocation(p,"routeLens"),cargoReady:gl.getUniformLocation(p,"cargoReady"), routeReach:gl.getUniformLocation(p,"routeReach"), detailedShadow:gl.getUniformLocation(p,"detailedShadow"),lightingUpgrade:gl.getUniformLocation(p,"lightingUpgrade"),practicalLighting:gl.getUniformLocation(p,"practicalLighting"),earthLighting:gl.getUniformLocation(p,"earthLighting"),gripContact:gl.getUniformLocation(p,"gripContact"),gripRadius:gl.getUniformLocation(p,"gripRadius")};
}
const coarseShadow=matchMedia("(pointer:coarse)").matches;
const maxShadow=gl?gl.getParameter(gl.MAX_TEXTURE_SIZE):1024;
let shadowSize=0, detailed=false;
function configureShadow(){
 const profile=engine.quality_shadow(Number(nativeQuality),Number(detailHardware),Number(coarseShadow),maxShadow);
 const desired=profile>>>1,chooseDetail=Boolean(profile&1);
 if(shadowSize===desired&&detailed===chooseDetail)return;
 const oldTexture=shadowTexture, oldFbo=shadowFbo;
 [shadowTexture,shadowFbo]=shadowBuffer(desired);
 if(oldTexture)gl.deleteTexture(oldTexture);
 if(oldFbo)gl.deleteFramebuffer(oldFbo);
 shadowSize=desired;detailed=chooseDetail;shadowDirty=true;worldVersion++;
}
let shadowDirty=true;
let visual=null,tileRow=null,entryMesh=null,entrySample=null,renderPlan=null,hudRow=null;
let worldVersion=0;
let scene,space,skyCopy,depth,shadowFbo,shadowTexture,earthTexture,starTexture,moonTexture,surfaceTexture,earthReady=0,starReady=0,moonReady=0,engine,active=false, frame=null, last=0;
let apolloBody=null,apolloModelActive=false, spacecraftArt=null;
// Wosy frame: [0..4] eye/aim, [5..7] velocity, [8..20] mission/contact;
// [21..22] body aim, [23..25] applied acceleration, [26] contact,
// [27] pre-grip speed², [28..32] altitude/entry/time/fuel/scenario,
// [33..36] translational and rotational controller commands, [37] simulated orbital seconds.
const sticks={move:{id:null,zone:0},elevation:{id:null,zone:1}};
let lastPickCamera=null,pickEquipment=null,pickFrame=null;
function invalidatePresentedPick(){if(lastPickCamera||pickFrame)worldVersion++;lastPickCamera=null;pickFrame=null;}
const equipmentRow=new Float32Array(15);
const pair=presentationPair(drawFallbackArm),pickNdc=new Float64Array(2);
const frameBorrow=borrowRow(Float32Array,()=>engine.memory),visualBorrow=borrowRow(Float64Array,()=>engine.memory),hudBorrow=borrowRow(Float64Array,()=>engine.memory);
const frameRow=new Float32Array(38),coastFrame=new Float32Array(38),visualRow=new Float64Array(64),ownedHud=new Float64Array(23);
const renderPose=visualRow.subarray(0,38),renderEye=visualRow.subarray(38,41),renderOptics=visualRow.subarray(44,46),renderRoll=visualRow.subarray(46,48),renderCenter=visualRow.subarray(49,53),renderBasis=visualRow.subarray(54,58);
const equipmentSource=ownedHud.subarray(0,15);
const browserKeys=new Map([["KeyA",0],["ArrowLeft",1],["KeyD",2],["ArrowRight",3],["KeyW",4],["ArrowUp",5],["KeyS",6],["ArrowDown",7],["ShiftLeft",10],["ShiftRight",11]]);
function batch() {
 const vao=gl.createVertexArray(), buffer=gl.createBuffer();
 gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
 for(const [i,n,offset] of [[0,3,0],[1,3,12],[2,2,24]]) {gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,32,offset);}
 return {vao,buffer,num:0};
}
// The same committed indexed batch is read by the Sun shadow and color passes.
function uploadIndexed(p,n,e,ne,kind,base,start){
 if(n<0||n%8||ne<=0||ne%3||ne/3>=6680||kind<0||kind>8||base<0||start<0)
  throw Error("Invalid Wosy indexed mesh");
 let vertices=new Float32Array(engine.memory.buffer,p,n),elements=new Uint16Array(engine.memory.buffer,e,ne);
 if(kind===7){
  const art=spacecraftArt.assemble(vertices,elements);
  vertices=art.vertices;elements=art.elements;n=vertices.length;ne=elements.length;
  networkHull.art=art.ranges;
 }
 const batch=kind===7?networkHull:kind===8?hatchMesh:kind===0?hull:room;
 gl.bindVertexArray(batch.vao);gl.bindBuffer(gl.ARRAY_BUFFER,batch.buffer);
 if(kind<2||kind===7||kind===8){
  if(base||start)throw Error("Invalid full indexed batch");
  gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.STATIC_DRAW);
  batch.indices??=gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,batch.indices);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,elements,gl.STATIC_DRAW);
  batch.num=ne;batch.vertexCapacity=n/8;
 }else{
  const id=kind-2;
  if(!batch.indices||base!==engine.scenery_motion(11+id)||n/8>ne||base+n/8>batch.vertexCapacity||
    start*8!==engine.scenery_motion(2*id)||ne*8!==engine.scenery_motion(2*id+1)||start+ne>batch.num)
   throw Error("Unmatched Wosy actuator slice");
  gl.bufferSubData(gl.ARRAY_BUFFER,base*32,vertices);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,batch.indices);
  gl.bufferSubData(gl.ELEMENT_ARRAY_BUFFER,start*2,elements);
 }
 shadowDirty=true;worldVersion++;
}
function uploadHands(p,n){
 if(n<0||n%24||n/24>=6680)throw Error("Invalid fallback hand mesh");
 gl.bindVertexArray(hand.vao);gl.bindBuffer(gl.ARRAY_BUFFER,hand.buffer);
 gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(engine.memory.buffer,p,n),gl.DYNAMIC_DRAW);
 hand.num=n/8;worldVersion++;
}
let importedArm=null,armSurfaceReady=false,panelStampReady=false,pressureStampReady=false,fasciaStampReady=false,hullCoatReady=false;
function uploadArm(bytes){
 const dv=new DataView(bytes);const n=dv.getUint32(4,true),elements=dv.getUint32(8,true);
 if(dv.getUint32(0,true)!==0x3356414b || n>40000 || elements>90000 || elements%3 || 12+n*24+elements*2!==bytes.byteLength)throw Error("Unexpected Apollo arm mesh");
 const vao=gl.createVertexArray();gl.bindVertexArray(vao);
 const verts=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,verts);
 gl.bufferData(gl.ARRAY_BUFFER,new Uint8Array(bytes,12,n*24),gl.STATIC_DRAW);
 for(const [location,size,type,offset,normalized] of [[0,3,gl.SHORT,0,false],[3,3,gl.SHORT,6,false],[1,4,gl.UNSIGNED_BYTE,12,true],[4,3,gl.BYTE,16,true],[5,3,gl.BYTE,19,true],[6,2,gl.UNSIGNED_BYTE,22,false]]){
   gl.enableVertexAttribArray(location);gl.vertexAttribPointer(location,size,type,normalized,24,offset);
 }
 const indices=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,indices);
 gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint8Array(bytes,12+n*24),gl.STATIC_DRAW);
 importedArm={vao,elements};engine.select_arm(1);worldVersion++;
}
function meshes(program,eva,pose,onlyStatic=false,viewCamera=null){
 // The body uses an integer joint default in generic slot 3. Station
 // VAOs disable that slot, but their shared float shader still reads it.
 gl.vertexAttrib4f(3,0,0,0,1);
 gl.uniform4f(program.armPose,0,0,0,-1);
 gl.bindVertexArray(room.vao);
 if(room.indices)gl.drawElements(gl.TRIANGLES,room.num,gl.UNSIGNED_SHORT,0);
 else gl.drawArrays(gl.TRIANGLES,0,room.num);
 if(eva && hull.num){gl.bindVertexArray(hull.vao);gl.drawElements(gl.TRIANGLES,hull.num,gl.UNSIGNED_SHORT,0);}
 if(eva && hatchMesh.num){gl.bindVertexArray(hatchMesh.vao);gl.drawElements(gl.TRIANGLES,hatchMesh.num,gl.UNSIGNED_SHORT,0);}
 if(eva && networkHull.num){
  gl.bindVertexArray(networkHull.vao);
  if(viewCamera&&networkHull.art){
   for(const p of spacecraftArt.visible(networkHull.art,viewCamera))
    gl.drawElements(gl.TRIANGLES,p.count,gl.UNSIGNED_SHORT,p.start*2);
  }else gl.drawElements(gl.TRIANGLES,networkHull.num,gl.UNSIGNED_SHORT,0);
 }
 if(!onlyStatic)drawFallbackArm(program,eva,pose);
}
function drawFallbackArm(program,eva,pose){
 gl.vertexAttrib4f(3,0,0,0,1);
 if(eva&&importedArm){
   gl.uniform4f(program.armPose,pose[12],pose[13],pose[14],pose[8]);
   gl.bindVertexArray(importedArm.vao);gl.drawElements(gl.TRIANGLES,importedArm.elements,gl.UNSIGNED_SHORT,0);
 }else{
   gl.uniform4f(program.armPose,0,0,0,-1);
   gl.bindVertexArray(hand.vao);gl.drawArrays(gl.TRIANGLES,0,hand.num);
 }
}
let skyFbo,skyTexture,skyW=0,skyH=0,skyDetailEpoch=0,backdropValid=false,previousShade=-1;
let fineEarth;
function bindOrbit(frame){
 fineEarth.bind();
 gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,earthTexture);gl.uniform1i(space.earth,1);gl.uniform1i(space.photo,earthReady);
 gl.activeTexture(gl.TEXTURE7);gl.bindTexture(gl.TEXTURE_2D,starTexture);gl.uniform1i(space.starMap,7);gl.uniform1i(space.starReady,starReady);
 gl.activeTexture(gl.TEXTURE9);gl.bindTexture(gl.TEXTURE_2D,moonTexture);gl.uniform1i(space.moonMap,9);gl.uniform1i(space.moonReady,moonReady);
 gl.uniform1i(space.upgradedSky,Number(upgradedSky));gl.uniform1f(space.earthAngle,frame.spin);gl.uniform4fv(space.orbitCenter,frame.center);
}
function bakeBackdrop(bind,w,h,orbit){
 const plan=engine.sky_plan(w,h,Number(upgradedSky),earthReady,starReady,moonReady,skyDetailEpoch);
 if(plan<0){backdropValid=false;return false;} // camera/sky changed: draw fresh directly without bake+copy
 if(plan===0)return backdropValid;
 const wide=skyW!==w || skyH!==h;
 if(wide){skyW=w;skyH=h;}
 gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,skyTexture);
 if(wide)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
 gl.bindFramebuffer(gl.FRAMEBUFFER,skyFbo);
 if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE){gl.bindFramebuffer(gl.FRAMEBUFFER,null);return false;}
 gl.disable(gl.DEPTH_TEST);bind(space);
 bindOrbit(orbit);
 gl.bindVertexArray(null);gl.drawArrays(gl.TRIANGLES,0,3);
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);
 backdropValid=true;return true;
}
const zoomHud=$("visor-zoom");
let visorZoom=1,zoomTimer;
function hideZoom(){clearTimeout(zoomTimer);zoomHud.hidden=true;}
function applyLens(next,notify=true){
 if(next===visorZoom)return;
 visorZoom=next;worldVersion++;skyDetailEpoch++;invalidatePresentedPick();
 const badge=menuString("zoom_packet",Number(notify),visorZoom,Number(active&&canPlay()),Number(engine.camera_mode(0)===0));
 if(badge.state){
  zoomHud.textContent=badge.text;zoomHud.hidden=false;
  if(zoomHud.animate&&!matchMedia("(prefers-reduced-motion: reduce)").matches){
   zoomHud.getAnimations().forEach(animation=>animation.cancel());
   zoomHud.animate([{opacity:1,offset:0},{opacity:1,offset:.60},{opacity:0,offset:1}],badge.state);
  }
  clearTimeout(zoomTimer);zoomTimer=setTimeout(hideZoom,badge.state);
 }
}
function selectView(view,fromPause=false){
 if(!apolloBody||frame?.[15]!==1||(fromPause?!pauseDialog.open:(!active||!canPlay())))return;
 const before=engine.camera_mode(0);
 if(engine.camera_mode(view===1?3:2)===before)return;
 hideZoom();applyLens(engine.interface_lens(0,0),false);
 clearDriftProjection();invalidatePresentedPick();worldVersion++;skyDetailEpoch++;hud();
}
function gesture(command,value=0,now=performance.now()){
 if(!engine?.camera_gesture)return 0;
 const before=engine.camera_mode(0);
 const receipt=engine.camera_gesture(command,value,now);
 if(receipt>0){
  if(engine.camera_mode(0)!==before){hideZoom();applyLens(engine.interface_lens(0,0),false);hud();}
  else applyLens(engine.interface_lens(0,0),command===3||command===6);
  clearDriftProjection();invalidatePresentedPick();worldVersion++;
 }
 return receipt;
}
let pointerPolicy=null;
const pointerContacts=createPointerContacts(()=>pointerPolicy);
const reducedCameraMotion=matchMedia("(prefers-reduced-motion: reduce)");
const waypoint=$("waypoint"),forwardMarker=$("reticle");
let markerPolicy=null, markerOverride=0;
const markerTarget={on:false,x:0,y:0,edge:0};
const markerForward={on:false,x:0,y:0,aim:false};
function syncMarkerFrame(target,x,y,edge,marker,fx,fy,alpha,ink,aim,route){
 markerTarget.on=Boolean(target);markerTarget.x=x;markerTarget.y=y;markerTarget.edge=edge;
 markerForward.on=Boolean(ink);markerForward.x=fx;markerForward.y=fy;markerForward.aim=Boolean(aim||route);
 waypoint.hidden=!target;forwardMarker.hidden=!marker;
 const place=(node,a,b)=>{
  const left=(50+50*a)+"%",top=(50-50*b)+"%";
  if(node.style.left!==left)node.style.left=left;
  if(node.style.top!==top)node.style.top=top;
 };
 if(target)place(waypoint,x,y);
 if(marker){
  place(forwardMarker,fx,fy);
  const opacity=String(alpha);
  if(forwardMarker.style.opacity!==opacity)forwardMarker.style.opacity=opacity;
 }
 forwardMarker.classList.toggle("aim-cue",Boolean(aim));
 forwardMarker.classList.toggle("route-aim",Boolean(route));
}
function updateFlightMarkers(){
 if(!markerPolicy)return;
 markerPolicy.marker_packet(Number(active&&!pauseDialog.open),Number(canPlay()),Number(!document.hidden),
   visual[60],visual[61],visual[62],visual[63],engine.forward_marker(0),engine.forward_marker(1),
   engine.forward_marker(2),visorZoom,hudRow?.[17]??0,hudRow?.[22]??0,markerOverride);
}
let powerArt=null;
let glow=null,relayDebris=null,relayPose=null,relaySparks=null,relayFx=null;
const relayReadiness=createRelayReadiness({
 load:async retry=>{
  const draw=await initRelayDebris(gl,program,view,new URL("./relay-debris.54c98ae1f0fa324d.mesh",import.meta.url),{reload:retry});
  if(gl.isContextLost())throw Error("Relay renderer unavailable");
  try {relaySparks=initRelaySparks(gl,program,view);}catch(e){console.warn(e.message);}
  return draw;
 },
 sync:(state,draw)=>{
  if(draw){relayDebris=draw;worldVersion++;}
  engine?.relay_render_ready(Number(state==="ready"));
 },
});
function relayLocalEligible(){
 return active&&frame?.[15]===1&&engine?.debris_pose?.(22)===1;
}
function startRelayInterception(){
 return relayReadiness.start(relayLocalEligible(),()=>engine.debris_control(4));
}
let menuPolicy=null,menuRows=null,menuText="";
const visualTelemetrySlots=new Array(7).fill("");
let visualFuelRatio=null;
let visualTelemetry={state:"",speed:null,altitude:null,fuel:null,capacity:null,oxygen:null,other:"",fuelRatio:null};
const hologramLayout=createHologramLayout(()=>menuPolicy);
let warningPolicy=null,warningObjective=0,warningText=[],warningPose=null;
let visorInstrument=null,inkWarning=null,inkState=false,hologramControls=null,missionPolicy=null,missionRows=null,missionCopy=[],missionTouchCopy=[];
let inkBounds={width:0,height:0,safe:{}};
function visorCanvasBounds(){
 const width=canvas.clientWidth,height=canvas.clientHeight;
 if(width!==inkBounds.width||height!==inkBounds.height){
  const css=getComputedStyle(main);
  const safe=Object.fromEntries(["top","right","bottom","left"].map(k=>[k,parseFloat(css.getPropertyValue("--ink-"+k))||0]));
  inkBounds={width,height,safe};
 }
 return inkBounds;
}
function heldHudPlacement(width,height){
 return menuPolicy?.held_hud_packet(Number(coarseShadow),Number(engine.camera_mode(0)===0),Number(active&&canPlay()),
   engine.field_grip(2,0),engine.field_grip(0,0),engine.field_grip(1,0),width,height)??0;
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
 const statusSlot=heldHudPlacement(width,height)&1;
 const leaveWindow=active&&canPlay()&&[25,26].includes(engine.mission_message()&255);
 const layout=hologramLayout.visor(width,height,coarseShadow,safe,leaveWindow,statusSlot);
 placeAccessibleTelemetry(statusSlot?layout:null);
 if(!visorInstrument)return;
 const label=id=>$(id).textContent;
 const warning=inkWarning;
 const report={
   leaveWindow,statusSlot,
   section:label("exercise"),objective:label("objective"),help:label("help"),compact:label("compact-help"),
   prompt:$("equipment-prompt").hidden?"":label("equipment-prompt"),
   telemetry:visualTelemetry,burn:$("flight-instrument").classList.contains("burn"),
   zoom:zoomHud.hidden?"":zoomHud.textContent,alert:warning?.label,
   target:markerTarget,marker:markerForward,
   warning:warning&&{x:warning.x,y:warning.y,angle:warning.angle},
 };
 const visible=show&&layout!==null;
 if(visible!==inkState){
   inkState=visible;
   if(visible)document.documentElement.dataset.orbitalInk="visor";
   else delete document.documentElement.dataset.orbitalInk;
 }
 if(visorInstrument.prepare({layout:visible?layout:null,density:canvas.width/Math.max(1,width),report,detached}))worldVersion++;
}
// Maps packet addresses to DOM elements, not copy or panel policy.
const menuIds=[null,"resume","pause-options","pause-controls","pause-restart","pause-source",
 "pause-back","camera","quality-toggle",null,"flight-guide-0","flight-guide-1",
 "flight-guide-2","flight-guide-3","menu","move-stick","elevation-stick","flight-guide-4"];
const menuNode=slot=>slot===9?relaySound:$(menuIds[slot]);
function readMenu(){
 menuRows=[];
 const state=menuPolicy.interface_packet(engine.interface_command(0),Number(!document.hidden),Number(canPlay()),
   Number(coarseShadow),engine.camera_mode(0),Number(nativeQuality),Number(soundSwitch.enabled()),Number(active));
 const rows=menuRows;menuRows=null;
 return {state,title:rows[0],rows:rows.slice(1).map((r,i)=>[i+1,r]).filter(x=>x[1])};
}
function bindMenu(packet){
 const byId=new Map(packet.rows);
 for(const slot of [1,2,3,4,5,6,7,8,9,10,11,12,13,17]){
  const node=menuNode(slot),parts=byId.get(slot);node.hidden=!parts;
  if(!parts)continue;
  const [label,value,,long]=parts;
  const copy=long||(value?label+": "+value:label);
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
 const show=packet.state!==0;
 const held=heldHudPlacement(width,height);
 const box=canvas.getBoundingClientRect();
 const items=[];
 const position=(node,r)=>{
  for(const [key,value] of [["left",r[0]+box.left],["top",r[1]+box.top],["width",r[2]],["height",r[3]]]){
   const formatted=value.toFixed(1)+"px";if(node.style[key]!==formatted)node.style[key]=formatted;
  }
 };
 const item=(node,kind,label,extra={})=>{
  if(!node||node.hidden)return;
  const r=node.getBoundingClientRect();
  if(r.width<1||r.height<1)return;
  items.push({kind,label,rect:[r.left-box.left,r.top-box.top,r.width,r.height],focus:document.activeElement===node,hover:node.matches(":hover"),...extra});
 };
 let panel=null;
 if(packet.state===2){
  const rows=packet.rows;
  const layout=hologramLayout.menu(width,height,safe,rows.length);
  panel={rect:layout.panel,tag:packet.title[0],title:packet.title[1],status:packet.title[2]};
  rows.forEach(([slot,[label,value,mark]],i)=>{
   const node=menuNode(slot);position(node,layout.rows[i]);item(node,"row",label,{value,mark,danger:slot===4});
  });
 }else if(show){
  for(const [slot,[label]] of packet.rows){
   const node=menuNode(slot);
   if(slot===14){position(node,hologramLayout.menu(width,height,safe,0).menu);item(node,"menu",label);}
   else if(!$("touch-controls").hidden)item(node,"stick",label,{caption:!(held&(slot===15?2:4)),motion:["--stick-x","--stick-y"].map(k=>parseFloat(node.style.getPropertyValue(k))||0)});
  }
  item($("push-off"),"flight",$("push-off").textContent);item($("coast"),"flight",$("coast").textContent);
  if(!networkTouch.hidden)for(const b of touchButtons)item(b,"flight",b.textContent);
  if(!relayLoadPanel.hidden){
   if(relayLoadRetry.hidden)item(relayLoadPanel,"message",relayLoadText.textContent);
   else item(relayLoadRetry,"flight",relayLoadRetry.textContent);
  }
 }
 if(hologramControls.prepare({width,height,density:canvas.width/Math.max(1,width),visible:show,panel,items}))worldVersion++;
}
function render(alpha) {
 if(!frame)return;
 const cssWidth=canvas.clientWidth,cssHeight=canvas.clientHeight;
 engine.quality_plan(cssWidth,cssHeight,nativeDpr(cssWidth,cssHeight,devicePixelRatio,
    Math.min(hardDimensions[0],backingLimit),Math.min(hardDimensions[1],backingLimit)),Number(nativeQuality));
 const [w,h,fraction]=renderPlan;
 if(previousShade!==fraction){previousShade=fraction;worldVersion++;}
 if(w!==canvas.width || h!==canvas.height){canvas.width=w;canvas.height=h;invalidatePresentedPick();}
 gl.viewport(0,0,w,h);
 // One owned presentation row; Wasm can grow or republish independently of WebGL.
 engine.project_visual(alpha,w/h,apolloBody?.stockEyeSeat?2:Number(Boolean(apolloBody)));
 updateFlightMarkers();
 const pose=renderPose,camera={eye:renderEye,yaw:visual[41],pitch:visual[42]};
 const [x,y,z]=camera.eye,{yaw:heading,pitch}=camera,drawBody=visual[43]===1;
 const optics=magnifiedOptics(renderOptics,visorZoom),roll=renderRoll;
 const orbit={spin:visual[48],center:renderCenter};
 const eva=pose[15]===1,body=eva&&apolloBody,entry=pose[32]===1;
 // Share the exact depth mapping between the station and stock suit so that
 // the original visor/near shell occludes naturally from the registered eye.
 const stockDepth=apolloBody?.stockEyeSeat&&eva&&!entry&&!drawBody;
 const stationView=eva&&!entry;
 const depthClip=stationView?(stockDepth?stockStationDepth:bodyStationDepth):[1.002,.10];
 const appleCamera={eye:camera.eye,basis:renderBasis,optics,roll};
 const fieldReady=id=>engine.field_ready(id)>0;
 const appleRow=engine.field_prop(12,16)===8013;
 const applePose=apple?appleRow?(()=>{
   const row=k=>engine.field_prop(12,k);
   const x=[row(4),row(5),row(6)],y=[row(7),row(8),row(9)];
   const z=[x[1]*y[2]-x[2]*y[1],x[2]*y[0]-x[0]*y[2],x[0]*y[1]-x[1]*y[0]];
   return {center:[row(1),row(2),row(3)],axes:[...x,...y,...z],reachable:fieldReady(8013)};
 })():{center:[0,1,2].map(i=>engine.opening_prop(appleElapsed,i)),angle:engine.opening_prop(appleElapsed,3)}:null;
 const appleVisible=Boolean(applePose&&appleInView(applePose,appleCamera,appleRadius));
 if(appleVisible!==appleWasVisible||(appleVisible&&appleElapsed!==appleLastDrawAge))worldVersion++;
 const heated=visual[58]>.01;
 const thirdPerson=engine.camera_mode(0)===1;
 if(eva&&upgradedSky&&earthReady&&active)fineEarth.update(h);
 prepareVisorInk(active&&stationView&&!document.hidden&&canPlay()&&!main.hasAttribute("data-wosy-intro"),thirdPerson);
 prepareHologramInterface();
 const scan=active&&canPlay()&&stationView&&!document.hidden;
 if(relayPartsPolicy.prepareCargo(stationView,!!cartridgeArt,active&&canPlay(),camera.eye))worldVersion++;
 const cargo=relayPartsPolicy.cargo;
 const tracked=scan?engine.scan_contacts(appleElapsed,(appleVisible?1:0)|(relayDebris&&relayPose?2:0)|0|(relayDebris?8:0),visorZoom):0;
 contactRows.length=0;
 if(relayPartsPolicy.packet(!!(stationView&&relayDebris),appleCamera,scan,contactRows))worldVersion++;
 const relayParts=relayPartsPolicy.poses;
 if(contactInk?.prepare(contactRows,canvas.clientWidth,canvas.clientHeight,scan,cargo.scan))worldVersion++;
 const draw=engine.draw_plan(worldVersion,w,h,Number(Boolean(apolloBody)),Number(upgradedSky));
 if(draw===0)return;
 if(hudRow)equipmentRow.set(equipmentSource);
 if(eva&&shadowDirty){
   shadowDirty=false;
   gl.bindFramebuffer(gl.FRAMEBUFFER,shadowFbo);
   gl.viewport(0,0,shadowSize,shadowSize);gl.enable(gl.DEPTH_TEST);
   gl.clear(gl.DEPTH_BUFFER_BIT);gl.useProgram(depth.p);
   gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(detailed?1.1:1.25,detailed?1.3:1.8);
   meshes(depth,eva,pose,true);
   gl.disable(gl.POLYGON_OFFSET_FILL);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,w,h);
 }
 function bind(o){
  gl.useProgram(o.p);gl.uniform3f(o.eye,x,y,z);
  gl.uniform4f(o.basis,visual[54],visual[55],visual[56],visual[57]);
  gl.uniform2fv(o.optics,optics);
  gl.uniform1i(o.eva,Number(eva));gl.uniform1f(o.renderFraction,fraction);gl.uniform2fv(o.roll,roll);
 }
 const cachedBackdrop=bakeBackdrop(bind,w,h,orbit);
 gl.clear(gl.DEPTH_BUFFER_BIT);
 gl.enable(gl.DEPTH_TEST);bind(scene);gl.uniform2fv(scene.depthClip,depthClip);
 bindEquipment(gl,scene,equipmentRow,active&&canPlay());
 gl.uniform1i(scene.practicalLighting,Number(upgradedPractical));gl.uniform1i(scene.lightingUpgrade,Number(upgradedSky));gl.uniform4fv(scene.earthLighting,orbit.center);
 // Both suit solvers use this same Wosy-derived rail anchor; shade only in contact.
 const grip=body?avatarRig.stationGrip(pose):null;
 const contact=(!apolloModelActive||upgradedPractical)?grip:null;
 if(contact){gl.uniform4f(scene.gripContact,...contact.center,contact.progress);gl.uniform1f(scene.gripRadius,contact.radius);}
 else gl.uniform4f(scene.gripContact,0,0,0,0);
 gl.uniform1i(scene.routeLens,!canPlay()?0:pose[20]);gl.uniform1i(scene.cargoReady,cargo.ready);gl.uniform1i(scene.routeReach,pose[10]);
 gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,shadowTexture);gl.uniform1i(scene.sunMap,2);gl.uniform1i(scene.detailedShadow,Number(detailed));
 gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D_ARRAY,surfaceTexture);gl.uniform1i(scene.surfaceTile,4);gl.uniform1i(scene.armSurfaceReady,Number(armSurfaceReady));gl.uniform1i(scene.panelStampReady,Number(panelStampReady));gl.uniform1i(scene.pressureStampReady,Number(pressureStampReady));gl.uniform1i(scene.fasciaStampReady,Number(fasciaStampReady));gl.uniform1i(scene.hullCoatReady,Number(hullCoatReady));gl.uniform1i(scene.stationFinish,Number(stationFinish));
 meshes(scene,eva,pose,Boolean(body),{eye:[x,y,z],basis:renderBasis,roll,optics});
 if(stationView&&wosyWall){

  if(wallView){
   const [px,py,pz,yaw0,pitch0]=wallView;
   if(Math.hypot(pose[0]-px,pose[1]-py,pose[2]-pz)>.08 ||
     Math.hypot(pose[3]-yaw0,pose[4]-pitch0)>.15 || thirdPerson){
    dismissWosyIntro();
   }
  }
  wosyWall(bind,depthClip,orbitalSun,{eye:camera.eye,basis:renderBasis,optics,roll},
    plaqueActions,active,phase());
 }
 if(appleVisible)apple(bind,depthClip,orbitalSun,applePose);
 appleWasVisible=appleVisible;appleLastDrawAge=appleElapsed;
 if(stationView&&relayDebris&&relayPose)relayDebris(bind,depthClip,orbitalSun,relayPose);
 for(const part of relayParts)relayDebris(bind,depthClip,orbitalSun,part);
 // Wosy publishes the persistent physical roster and visibility. Drawing
 // these instances never creates, teleports, or expires a body.
 if(stationView&&relayDebris)for(let i=0,out=engine.field_debris_count();i<out;i++){
  if(active&&canPlay()&&engine.scan_value(i+8,4)<=0)continue;
  const pose=debrisRenderPose(field=>engine.field_debris(i,field));
  if(pose){pose.reachable=fieldReady(8001+i);relayDebris(bind,depthClip,orbitalSun,pose);}
 }
 if(stationView&&relaySparks&&relayFx)relaySparks(bind,depthClip,relayFx);
 if(stationView&&powerArt){
  const p=engine.power_part,phase=p(0);
  if(phase===2||phase===3){powerArt(bind,depthClip,orbitalSun,[p(1),p(2),p(3)],[p(4),p(5),p(6)],p(7)===304);}
 }

 if(cargo.located&&cartridgeArt){
  cartridgeArt(bind,depthClip,orbitalSun,cargo.position,cargo.axis,cargo.spin,cargo.glow,cargo.fill);
 }

 if(openingDebug&&(frameReports.length<6||appleElapsed>=1.0&&appleElapsed<1.05||[3,4.95,5.05,6,10].some(age=>appleElapsed>=age&&appleElapsed<age+.065))){
  frameReports.push({reportedAt:performance.now(),tracedAppleSeconds:appleElapsed,appleDraw:appleVisible,appleCenter:applePose?.center??null,stockEyeSeat:!!stockDepth,
   viewport:[canvas.clientWidth,canvas.clientHeight,w,h],wallTexture:wosyWall?.textureSize,eye:Array.from(camera.eye),
   basis:Array.from(renderBasis),optics:Array.from(optics),roll:Array.from(roll),pose:Array.from(pose.subarray(0,5)),hudHeld:!!wallView,openingPhase:phaseName(),oxygen:engine.network_status?.(0),fuel:engine.network_status?.(1),leg:pose[16]});
  window.orbitalEntryDiagnostics=frameReports;
 }
 let suitPose=pose,suitOptions=null;
 if(body){
  // Keep meter-scale suit vertices precise millions of meters from Kestrel.
  const relative=entry?{...camera,eye:camera.eye.map((n,i)=>n-pose[i])}:camera;
  if(entry){suitPose=pose.slice();suitPose[0]=0;suitPose[1]=0;suitPose[2]=0;}
  suitOptions={camera:relative,optics,thirdPerson:drawBody,cameraTransfer:visual[53]===1&&!drawBody,roll,sunDirection:orbitalSun,contact:grip,stationSun:apolloModelActive&&!entry,earthLighting:upgradedSky?orbit.center:null,shadowDetail:detailed,renderFraction:fraction,depthClip};
  body.draw(suitPose,suitOptions);
 }
 if(stationView&&wosyWall)wosyWall.observe(bind,depthClip);else wosyWall?.suppress(plaqueActions);
 let pendingPick=null;
 if(active&&(equipmentRow[8]||engine.network_shape)){
  const q=pair.write();pendingPick=q;
  q.w=w;q.h=h;q.eva=eva;q.body=body;q.pose.set(pose);q.depthClip.set(depthClip);
  q.eye.set(camera.eye);q.optics.set(optics);q.roll.set(roll);q.equipment.set(equipmentRow);q.basis.set(renderBasis);
  if(body){
   q.suitPose.set(suitPose);
   const o=q.options,c=suitOptions.camera;
   o.camera.eye.set(c.eye);o.camera.yaw=c.yaw;o.camera.pitch=c.pitch;
   o.thirdPerson=suitOptions.thirdPerson;o.cameraTransfer=suitOptions.cameraTransfer;
   // stationGrip builds an independent snapshot of its rail basis and contact points.
   o.sunDirection=suitOptions.sunDirection;o.contact=suitOptions.contact;
   o.stationSun=suitOptions.stationSun;o.shadowDetail=suitOptions.shadowDetail;o.renderFraction=suitOptions.renderFraction;o.depthClip=q.depthClip;
   if(suitOptions.earthLighting)q.earth.set(suitOptions.earthLighting);
   o.earthLighting=suitOptions.earthLighting?q.earth:null;
  }
 }
 // The background lies behind the mesh; early depth rejects the sky and globe
 // across the station rather than shading those pixels and drawing over them.
 gl.depthMask(false);
 if(cachedBackdrop){
   gl.useProgram(skyCopy.p);
   gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,skyTexture);gl.uniform1i(skyCopy.backdrop,3);
 }else{
   bind(space);bindOrbit(orbit);
 }
 if(stationView){gl.depthRange(1,1);gl.depthFunc(gl.LEQUAL);}
 gl.bindVertexArray(null);gl.drawArrays(gl.TRIANGLES,0,3);gl.depthMask(true);
 if(stationView){gl.depthRange(0,1);gl.depthFunc(gl.LESS);}
 if(body)apolloBody.drawInteriorVisor();
 if(heated){
  if(!glow){engine.reentry_shell();glow=reentryGlow(gl,entryMesh);}
  engine.reentry_visual();
  glow(entrySample,renderBasis,optics,roll);
 }
 if(drawDrift&&active&&canPlay()&&stationView&&!document.hidden){
  const now=performance.now(),scale=w/Math.max(1,canvas.clientWidth);
  if(pose[9]===0&&Math.hypot(frame[5],frame[6],frame[7])>=.08){
   // This historical horizon owns the matching frame origin until refreshed.
   const s=driftSnapshot;
   if(!s||now>=driftUpdateAt||Math.hypot(frame[5]-s[5],frame[6]-s[6],frame[7]-s[7])>.20){
    driftCache=engine.drift_horizon();coastFrame.set(frame);driftSnapshot=coastFrame;driftUpdateAt=now+72;
   }
   drawDrift(bind,depthClip,driftSnapshot,driftCache,scale);
  }else clearDriftProjection();
  if(tracked>0){
   for(let i=0;i<3;i++){
    trackedRow[i]=engine.scan_value(tracked,5+i);
    trackedRow[5+i]=engine.scan_value(tracked,8+i);
   }
   drawDrift(bind,depthClip,trackedRow,engine.scan_value(tracked,11),scale,true);
  }
 }else clearDriftProjection();
 if(!pauseDialog.open){
  if(inkState&&visorInstrument)visorInstrument.render(bootInk);
  contactInk?.render();
 }
 hologramControls?.render();
 if(bootFrame!==null&&bootRenderer&&!thirdPerson&&!document.hidden){
  const bounds=visorCanvasBounds();
  const layout=hologramLayout.visor(bounds.width,bounds.height,coarseShadow,bounds.safe,false,0);
  // A size without visor zones can still leave startup after its timeline.
  bootRenderer(bootFrame,bounds,layout?[layout.route,layout.status]:[]);
  if(!gl.isContextLost())flightSession(6,0,0,0);
 }
 if(pendingPick&&w>0&&h>0&&!gl.isContextLost()){
  const rect=canvas.getBoundingClientRect();
  pendingPick.rect.left=rect.left;pendingPick.rect.top=rect.top;
  pendingPick.rect.width=rect.width;pendingPick.rect.height=rect.height;
  lastPickCamera=pair.commit();pickFrame=lastPickCamera.equipment;
 }else{invalidatePresentedPick();}
 return w>0&&h>0;
}
let lastEquipmentId=0,lastHudActive=false;
function dispatchCoast(request,repeated=false){
 if(!menuPolicy||!engine)return;
 engine.hud_view();
 const command=menuPolicy.coast_command(request,+active,+(canPlay()&&!pauseDialog.open),
   hudRow[22],engine.kit_status(),engine.input_status(),+repeated);
 if(command)engine.input_action(command);
}
function hud(){
 if(!canPlay())return;

 const eva=frame[15]===1;
 engine.hud_view();
 const [speed,driftAngle,showDrift,isEntry,lost,,,flightStatus]=hudRow;
 const view=flightHud(hudRow,frame[16],coarseShadow,engine.kit_status?.()??0);
 if(hudRow[8]!==lastEquipmentId||active!==lastHudActive){
  lastEquipmentId=hudRow[8];lastHudActive=active;worldVersion++;
 }

 const controls=menuString("flight_controls_packet",+active,+(canPlay()&&!pauseDialog.open),isEntry,frame[29],
   +eva,+Boolean(apolloBody),engine.camera_mode(0),hudRow[22],engine.kit_status(),engine.input_status());
 const buttons=controls.state;
 $("touch-controls").hidden=!(buttons&2);
 const coastButton=$("coast");
 const queriedSecondary=secondary.query();
 const secondaryView=menuString("secondary_packet",queriedSecondary,Number(interceptionPointerCaptured()),Number(active&&canPlay()));
 const nextSecondary=secondaryView.state;
 const secondButton=$("push-off");
 secondButton.hidden=!nextSecondary;
 if(nextSecondary){const text=secondaryView.text;if(secondButton.textContent!==text)secondButton.textContent=text;
  secondButton.dataset.secondary=String(nextSecondary);secondButton.setAttribute("aria-keyshortcuts","Q");}

 coastButton.hidden=!(buttons&64);
 const coastReset=menuPolicy.coast_command(0,+active,+(canPlay()&&!pauseDialog.open),hudRow[22],engine.kit_status(),engine.input_status(),0);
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
   instrument.setAttribute("aria-label","Flight telemetry");
   instrument.setAttribute("aria-live","off");
 }

 const visor=Boolean(buttons&1);
 $("visor-instructions").hidden=!visor;
 $("controls").hidden=!visor;
 instrument.hidden=!visor;
 instrument.classList.toggle("burn",view.burn);
 instrument.classList.toggle("contact",flightStatus===6);
 const entry=isEntry===1;
 $("flight-keys").hidden=!(buttons&8);$("entry-keys").hidden=!(buttons&4);
 const signalLost=lost===1;
 text("systems",view.systems);
 main.classList.toggle("signal-lost",signalLost);
 const facts=[Number(active),Number(entry),Number(eva),Number(view.far),
    flightStatus,speed,frame[31],engine.network_status(4),engine.network_status(0),frame[28]/1000,engine.entry_flow(5)/1000,frame[30]];
 text("flight-speed",menuString("telemetry_packet",...facts).text);
 visualTelemetrySlots.fill("");visualFuelRatio=null;
 menuPolicy.visor_telemetry(...facts);
 const [state,speedLabel,altitude,fuel,capacity,oxygen,other]=visualTelemetrySlots;
 visualTelemetry={state,speed:speedLabel||null,altitude:altitude||null,fuel:fuel||null,capacity:capacity||null,
   oxygen:oxygen||null,other,fuelRatio:visualFuelRatio};
 const vector=$("drift-vector");
 vector.style.opacity=String(showDrift);
 vector.style.transform="rotate("+driftAngle+"rad)";
 main.classList.toggle("console-hud",view.console);
 text("objective",view.objective);
 text("help",view.tip);
 text("compact-help",view.short);
 $("compact-help").hidden=!view.short;
 const instruction=view.instruction;
 $("equipment-prompt").hidden=!instruction;
 text("equipment-prompt",instruction);
 text("exercise",view.section);
 updateNetworkHud();
}
function text(id,value){const node=$(id);if(node.textContent!==value)node.textContent=value;}
const timing=new URLSearchParams(location.search).get("debug")==="timing"?setupTiming():null;
function setupTiming(){
 const panel=document.createElement("aside");
 panel.setAttribute("aria-label","Local timing diagnostics");
 panel.className="orbital-timing";
 const readout=document.createElement("output"), start=document.createElement("button"), save=document.createElement("button");
 start.type=save.type="button";start.textContent="Record trace";save.textContent="Save trace";save.disabled=true;
 panel.append(readout,start,save);document.querySelector("main").append(panel);
 let samples=[],on=false,epoch=0,prev=0,refresh=0,buffer=[];
 const size=()=>[canvas.width,canvas.height];
 const device=()=>{
  const ext=gl?.getExtension("WEBGL_debug_renderer_info");
  if(!ext)return "renderer not reported";
  const r=String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL));
  return /swiftshader|llvmpipe|swrast|software|warp|basic render driver/i.test(r)?"software rasterizer":"renderer not identified as software";
 };
 const kind=device();
 start.onclick=()=>{
   if(on){on=false;start.textContent="Record trace";save.disabled=!samples.length;}
   else{samples=[];epoch=0;on=true;start.textContent="Stop trace";save.disabled=true;}
 };
 save.onclick=()=>{
   const url=URL.createObjectURL(new Blob([JSON.stringify({
     format:"orbital-raf-v1",rendererClass:kind, samples,
     columns:["elapsedMs","rafDeltaMs","backingWidth","backingHeight","deck","leg","phase","locked"]
   })],{type:"application/json"}));
   const a=document.createElement("a");a.href=url;a.download="orbital-frame-trace.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 };
 return t=>{
   const dt=t-prev;prev=t;
   if(dt>0&&dt<1000){buffer.push(dt);if(buffer.length>60)buffer.shift();}
   const [w,h]=size();
   if(on&&active&&frame&&samples.length<18000){
    if(!epoch)epoch=t;
    samples.push([Math.round((t-epoch)*10)/10,Math.round(dt*10)/10,w,h,frame[15],frame[16],frame[9],frame[17]]);
    if(samples.length===18000)start.click();
   }
   if(t-refresh>400){
    refresh=t;
    const sorted=buffer.slice().sort((a,b)=>a-b);
    const p90=sorted.length?sorted[Math.floor((sorted.length-1)*.9)].toFixed(1):"—";
    readout.textContent=w+"×"+h+" backing · rAF P90 "+p90+" ms";
   }
 };
}
function animate(t){
 requestAnimationFrame(animate);
 if(!last)last=t;
 const period=Math.max(0,t-last);
 if(t>last)last=t;
 appleElapsed=flightSession(12,t,Number(active&&!document.hidden),0);
 engine.quality_adapt(period,Number(active),Number(nativeQuality),Number(rasterSoftware));
 relayAudio.setActive(active&&canPlay()&&!document.hidden);
 if(flightSession(14,0,0,0)===1)engine.field_begin(appleElapsed);
 const ticks=flightSession(11,0,Number(active),Number(pauseDialog.open));
 const alpha=ticks<0?1:engine.input_advance(period,ticks);
 if(active&&canPlay())gesture(7,0,t);
 updateWosyLaunch(t);
 if(active&&canPlay()&&!document.hidden&&engine.camera_advance(period/1000,Number(reducedCameraMotion.matches)))worldVersion++;
 if(engine.input_status()&8)hud();
 if(active&&canPlay()&&frame?.[15]===1&&engine.kit_status()>0){
  const next=debrisRenderPose(engine.debris_pose);
  const fx=relaySignals(engine.relay_effects);
  if(fx.visible||relayFx?.visible)worldVersion++;
  relayFx=fx;
  if(next||relayPose)worldVersion++;
  relayPose=next;
 }else if(relayPose||(active&&relayFx)){relayPose=null;relayFx=null;worldVersion++;}
 soundFeed.sample();
 wosyWall?.poll();
 if(active&&wosyWall?.needsProbe())worldVersion++;
 if(!entryAwaitingFrame)render(alpha);
 else {
  try{
   if(active&&render(alpha)){
    if(gl.isContextLost()||gl.getError()!==gl.NO_ERROR)throw Error("Could not submit the first world frame.");
    entryAwaitingFrame=false;flightSession(2,0,0,0);clearOpening();gameEntry.rendered();
   }
  }catch(error){
   entryAwaitingFrame=false;active=false;
   $("intro").hidden=false;$("error").textContent=String(error.message);
   setOpeningFailure("Wosy could not prepare the station view. Reload to try again.");gameEntry.failed();console.error(error);
  }
 }
 updateNetworkHud();updateNetworkVisor();updateNetworkTouch();updateRelayReadiness();
 if(timing)timing(t);
}
const finePointer=matchMedia("(any-pointer: fine) and (any-hover: hover)");
let capturePending=false,hadDesktopLock=false,lookSuspended=false;
const canCaptureDesktop=typeof canvas.requestPointerLock==="function";
const lockedLook=()=>document.pointerLockElement===canvas;
const desktopHint=$("desktop-mouse-hint");
function syncDesktopHint(){
 desktopHint.hidden=!finePointer.matches||lockedLook()||!canCaptureDesktop;
}
finePointer.addEventListener("change",syncDesktopHint);
function captureDesktopLook(){
 if(lockedLook()||capturePending)return true;
 lookSuspended=false;
 if(!canCaptureDesktop)return false;
 capturePending=true;
 canvas.focus({preventScroll:true});
 try{
  const result=canvas.requestPointerLock();
  result?.catch(pointerLockFailed);
  return true;
 }catch{pointerLockFailed();return false;}
}
function pointerLockFailed(){
 capturePending=false;syncDesktopHint();
}
document.addEventListener("pointerlockerror",()=>{if(capturePending)pointerLockFailed();});
document.addEventListener("pointerlockchange",()=>{
 if(!lockedLook()&&!capturePending&&!hadDesktopLock)return;
 capturePending=false;
 const prev=hadDesktopLock;
 hadDesktopLock=lockedLook();
 if(hadDesktopLock&&!active){document.exitPointerLock();return;}
 if(prev&&!hadDesktopLock){
  lookSuspended=true;clear();
  // Chrome can consume Escape itself to clear pointer lock. Pause here as
  // well, even if the page never receives that key event.
  if(active&&canPlay()){
   pauseFromLockUntil=performance.now()+250;
   pauseExercise();
  }
 }
 syncDesktopHint();
});
window.addEventListener("mousemove",e=>{
 if(!active||!canPlay()||!Number.isFinite(e.movementX)||!Number.isFinite(e.movementY))return;
 if(lockedLook()){pointerPolicy?.pointer_look(phase(),0,e.movementX,e.movementY);return;}
 // An embedded or managed browser can decline pointer lock. The mouse
 // still steers inside the canvas, with no button or permission required.
 if(!lookSuspended&&e.target===canvas&&!e.buttons&&!e.sourceCapabilities?.firesTouchEvents){
  pointerPolicy?.pointer_look(phase(),1,e.movementX,e.movementY);
 }
});
function releaseDesktopLook(){
 if(lockedLook())document.exitPointerLock();
}
function centerEquipment(){
 const r=canvas.getBoundingClientRect();
 tryEquipment(r.left+r.width/2,r.top+r.height/2);
}
function receiveFixtureAction(result){
 if(result===0)return false;
 const accepted=missionPolicy?.mission_hud_notice(result,performance.now());
 if(accepted){worldVersion++;updateNetworkHud();}
 if(accepted===2)updateNetworkTouch();
 return accepted===1;
}
function useNearbyEquipment(){
 if(!active||!canPlay())return;
 receiveFixtureAction(engine.context_action());
}
syncDesktopHint();
function clearPointers(){pointerContacts.clear();for(const stick of Object.values(sticks))resetStickVisual(stick);invalidatePresentedPick();}
function tryEquipment(clientX,clientY){
 if(!active||!canPlay()||!lastPickCamera)return;
 const bounds=canvas.getBoundingClientRect(),shown=lastPickCamera.rect;
 if(gl.isContextLost()||lastPickCamera.w!==canvas.width||lastPickCamera.h!==canvas.height||
    shown.left!==bounds.left||shown.top!==bounds.top||shown.width!==bounds.width||shown.height!==bounds.height){invalidatePresentedPick();return;}
 if(!pickCoordinates(lastPickCamera,bounds,clientX,clientY,pickNdc))return;
 const x=pickNdc[0],y=pickNdc[1];
 const ray=screenRay(x,y,lastPickCamera);
 const result=engine.world_use_ray(...lastPickCamera.eye,...ray);
 if(result!==0){receiveFixtureAction(result);return;}
 if(engine.world_pick_blocked()!==0)return;
 if(!pickFrame?.[8]||!pickEquipment)return;
 const selected=pickEquipment(x,y,lastPickCamera,pickFrame);
 if(selected)engine.equipment_activate(selected);
}
main.addEventListener("pointerdown",e=>{
 if(!active||e.pointerType!=="touch"||(e.target!==canvas&&!e.target.closest(".thumb-zone")))return;
 pointerContacts.touchDown(e.pointerId);
},true);
for(const type of ["pointerup","pointercancel","lostpointercapture"])
 window.addEventListener(type,e=>pointerContacts.touchUp(e.pointerId),true);
function clear(){engine?.input_clear();clearPointers();}
canvas.addEventListener("wheel",e=>{
 if(!active||!canPlay()||e.metaKey||e.altKey||!Number.isFinite(e.deltaY)||!e.deltaY||!e.cancelable)return;
 e.preventDefault();
 const pixels=wheelPixels(e.deltaY,e.deltaMode,canvas.clientHeight);
 if(e.ctrlKey){gesture(6,pixels);return;}
 if(engine.camera_mode(0)===0)applyLens(engine.interface_lens(2,pixels));
},{passive:false});
canvas.addEventListener("pointerdown",e=>{
 if(!active||e.button!==0)return;
 if(e.pointerType==="touch"){
  if(pointerContacts.beginFree(e,active))canvas.setPointerCapture(e.pointerId);
  return;
 }
 if(!pointerContacts.canMouse(active))return;
 if(e.pointerType==="mouse"&&canPlay()){
  if(lockedLook()){centerEquipment();return;}
  if(captureDesktopLook())return;
 }
 pointerContacts.beginMouse(e,Object.values(sticks).some(stick=>stick.id!==null));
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
 const tap=e.pointerType==="touch"||pointerContacts.hasTouch(e.pointerId)?
  pointerContacts.endFree(e,event==="pointerup"):pointerContacts.endMouse(e,event==="pointerup");
 if(tap)tryEquipment(e.clientX,e.clientY);
});
function resetStickVisual(stick){
 stick.id=null;stick.node?.style.removeProperty("--stick-x");stick.node?.style.removeProperty("--stick-y");
}
function applyThumb(zone,width,x,y,cssX,cssY){
 const node=(zone===0?sticks.move:sticks.elevation).node;
 node.style.setProperty("--stick-x",`${cssX}px`);
 node.style.setProperty("--stick-y",`${cssY}px`);
 engine.input_stick(zone,width,x,y);
}
for(const [name,stick] of Object.entries(sticks)){
 const node=stick.node=$(`${name}-stick`);
 node.addEventListener("pointerdown",e=>{
  if(e.pointerType!=="touch"||!pointerPolicy?.pointer_allowed(2,+active,+canPlay(),+(stick.id!==null),0))return;
  stick.id=e.pointerId;stick.startX=e.clientX;stick.startY=e.clientY;
  pointerPolicy.pointer_thumb(2,stick.zone,0,0,0,0);
  node.setPointerCapture(e.pointerId);
 });
 node.addEventListener("pointermove",e=>{
  if(stick.id!==e.pointerId)return;
  const dx=e.clientX-stick.startX,dy=e.clientY-stick.startY;
  pointerPolicy.pointer_thumb(3,stick.zone,innerWidth,dx,dy,Math.hypot(dx,dy));
 });
 for(const type of ["pointerup","pointercancel","lostpointercapture"])node.addEventListener(type,e=>{
  if(stick.id===e.pointerId){
   pointerPolicy.pointer_thumb(4,stick.zone,0,0,0,0);
   resetStickVisual(stick);engine.input_release(stick.zone);
  }
 });
}
window.addEventListener("blur",()=>{releaseDesktopLook();clear();});
document.addEventListener("visibilitychange",()=>{flightSession?.(7,0,0,0);if(document.hidden){releaseDesktopLook();clear();}worldVersion++;});
window.addEventListener("keydown",e=>{
 if(!active||e.altKey||e.ctrlKey||e.metaKey)return;
 if(e.target instanceof HTMLElement&&e.target.matches("select,input,textarea,[contenteditable]"))return;
 if(e.target===plaqueLink||e.target===plaqueStart||e.target===plaqueControls)return;
 if(!canPlay()){
  const arrow={ArrowLeft:1,ArrowRight:2,ArrowUp:3,ArrowDown:4}[e.code]??0;
  if(pointerPolicy?.pointer_opener(arrow,phase()))e.preventDefault();
  return;
 }
 if(e.code==="KeyX"){
   dispatchCoast(1,e.repeat);
   return;
 }
 if(e.code==="KeyE"){
   if(e.shiftKey&&engine.kit_status?.()===2){e.preventDefault();if(!e.repeat){engine.network_release();updateNetworkHud();updateNetworkTouch();}return;}
   if(e.target instanceof HTMLElement&&e.target.closest("button,select,input,dialog,[contenteditable]"))return;
   e.preventDefault();
   if(!e.repeat)useNearbyEquipment();
   return;
 }
 if(e.code==="Space"){
   if(e.target instanceof HTMLElement&&e.target.closest("button,a,select,input,dialog,[contenteditable]"))return;
   e.preventDefault();
   if(!e.repeat)useNearbyEquipment();
   return;
 }
 const slot=browserKeys.get(e.code);if(slot!==undefined){e.preventDefault();engine.input_key(slot,1);}
});
window.addEventListener("keyup",e=>{const slot=browserKeys.get(e.code);if(slot!==undefined)engine?.input_key(slot,0);});
const pauseDialog=$("pause"),menuButton=$("menu");
const quality=$("render-quality"),qualityLabel=quality.parentElement;
quality.value=nativeQuality?"full":"auto";
quality.addEventListener("change",()=>{
 nativeQuality=quality.value==="full";
 const url=new URL(location.href);
 if(nativeQuality)url.searchParams.set("quality","full");else url.searchParams.delete("quality");
 history.replaceState(null,"",url);
 if(engine)configureShadow();
 worldVersion++;
});
function enter(which,preview=false){
 soundFeed.reset();
 missionPolicy?.mission_hud_notice(0,performance.now());
 clearDriftProjection();
 appleElapsed=flightSession(13,0,0,0);
 if(wallView)dismissWosyIntro();
 hideZoom();applyLens(engine.interface_lens(3,0),false);
 clear();engine.input_advance(0,0);if(which===2)engine.select_reentry();else engine.select_deck(which);engine.tick(0,0,0,0);
 active=true;last=performance.now();$("intro").hidden=true;hud();
 if(which===1&&!preview)relayReadiness.request();
}
$("camera").onclick=()=>{if(pauseDialog.open)selectView(1-engine.camera_mode(0),true);};
$("push-off").onclick=()=>{if(!$("push-off").hidden)secondary.execute(Number($("push-off").dataset.secondary));};
$("coast").onclick=()=>dispatchCoast(1);
$("reset").onclick=()=>{
 if(!engine)return;
 if(wosyHome&&!canPlay()){
  cancelWosyBoot();enter(1,true);
  engine.opening_attitude(Number(canvas.clientWidth/canvas.clientHeight<1.12));
  wallView=Array.from(frame.subarray(0,5));
  main.setAttribute("data-wosy-intro","");
  return;
 }
 enter(frame[32]===1?2:frame[15]);
};
function restartExercise(){enter(frame[32]===1?2:frame[15]);}
function syncPausePanel(preferred){
 if(menuPolicy)bindMenu(readMenu());
 preferred?.focus();worldVersion++;
}
function closePause(event){
 engine.interface_command(2);
 pauseDialog.close();$("launch-settings").append(qualityLabel);
 worldVersion++;
 active=true;lookSuspended=false;last=performance.now();menuButton.focus();hud();
 if(event?.isTrusted&&event.pointerType!=="touch"&&finePointer.matches)captureDesktopLook();
}
function pauseExercise(){
 missionPolicy?.mission_hud_notice(0,performance.now());
 if(!active||!canPlay())return;
 hideZoom();
 active=false;releaseDesktopLook();
 clearPointers();engine.input_advance(0,2);hud();
 $("pause-settings").append(qualityLabel);
 engine.interface_command(1);
 pauseDialog.showModal();syncPausePanel($("resume"));
}
let escapeDown=false,pauseFromLockUntil=0;
window.addEventListener("keyup",e=>{if(e.key==="Escape")escapeDown=false;});
window.addEventListener("blur",()=>{escapeDown=false;});
window.addEventListener("keydown",e=>{
 if(e.key!=="Escape"||e.altKey||e.ctrlKey||e.metaKey)return;
 if(!canPlay()){if(phase()===1){e.preventDefault();flightSession(4,0,0,0);updateWosyLaunch(performance.now());}return;}
 if(!active&&pauseDialog.open&&engine.interface_command(0)>1&&!e.repeat&&!escapeDown){
  e.preventDefault();escapeDown=true;engine.interface_command(4);syncPausePanel($("pause-options"));return;
 }
 if(active){
  e.preventDefault();
  if(!e.repeat&&!escapeDown){escapeDown=true;pauseExercise();}
 }else if(pauseDialog.open&&(e.repeat||escapeDown||performance.now()<pauseFromLockUntil)){e.preventDefault();}
});
pauseDialog.addEventListener("cancel",e=>{
 e.preventDefault();
 if(!escapeDown&&performance.now()>=pauseFromLockUntil){escapeDown=true;closePause();}
});
menuButton.onclick=pauseExercise;
$("resume").onclick=closePause;
$("pause-options").onclick=()=>{if(engine.interface_command(3)===2)syncPausePanel($("pause-back"));};
$("pause-controls").onclick=()=>{if(engine.interface_command(5)===3)syncPausePanel($("pause-back"));};
$("pause-back").onclick=()=>{const was=engine.interface_command(0);if(engine.interface_command(4)===1)syncPausePanel($(was===3?"pause-controls":"pause-options"));};
$("quality-toggle").onclick=()=>{
 quality.value=nativeQuality?"auto":"full";
 quality.dispatchEvent(new Event("change"));worldVersion++;
};
$("pause-restart").onclick=()=>{closePause();restartExercise();};
for(const [name,scenario] of [["start",1],["training",0],["reentry",2]]){
 $(name).onclick=e=>{enter(scenario);if(e.isTrusted&&e.pointerType!=="touch"&&finePointer.matches)captureDesktopLook();};
}
let room,hand,hull,networkHull,hatchMesh;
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
 const [response,hints,sessionResponse,menuResponse,soundResponse,markerResponse,flightHudResponse,pointerResponse,warningResponse,spacecraftResponse,spacecraftMeshResponse,relayPartsResponse,contactResponse]=await Promise.all([
  fetch(new URL("./orbital-wosy-network.e321d845f40e6150.wasm",import.meta.url)),
  fetch(new URL("./mission-hud-metrics.1ae0d4210df7cca5.wasm",import.meta.url)),
  fetch(new URL("./flight-session.40a2d7341d6bd059.wasm",import.meta.url)),
  fetch(new URL("./menu-presentation.63be71441ece0f5d.wasm",import.meta.url)),
  fetch(new URL("./audio.071e8601fa8136cf.wasm",import.meta.url)),
  fetch(new URL("./hud-marker.fca0a4bbb98a29fe.wasm",import.meta.url)),
  fetch(new URL("./flight_hud.d8aceeb921d7353b.wasm",import.meta.url)),
  fetch(new URL("./pointer-intent.2b77c6554179e6d1.wasm",import.meta.url)),
  fetch(new URL("./network-warning.e1605647dd09341e.wasm",import.meta.url)),
  fetch(new URL("./spacecraft-assembly.63ec94156ef9bea4.wasm",import.meta.url)),
  fetch(new URL("./spacecraft-art.beabad87c0890b62.mesh",import.meta.url)),
  fetch(new URL("./relay-parts.4df9246f6a47ab68.wasm",import.meta.url)),
  fetch(new URL("./contact-layout.9c5fec957b39a970.wasm",import.meta.url)),
 ]);
 if(!hints.ok)throw Error("Mission HUD could not be downloaded.");
 if(!response.ok)throw Error("The station engine could not be downloaded.");
 const {instance}=await WebAssembly.instantiate(await response.arrayBuffer(),{
  orbital:{
   indexed:uploadIndexed,hands:uploadHands,
   avatar_rig(p,n){rigRow=new Float64Array(engine.memory.buffer,p,n);},
   material_art(p,n){if(n!==120)throw Error("Unexpected station material profile");materialArt=new Float64Array(engine.memory.buffer,p,n).slice();},
   sky_art(p,n){if(n!==37)throw Error("Unexpected celestial profile");skyArt=new Float64Array(engine.memory.buffer,p,n);},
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
 soundSwitch=bindSwitch({policy:soundFeed,audio:relayAudio,button:relaySound,storage:soundStorage,invalidate:()=>{worldVersion++;}});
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
 let copy="",touchCopy="";
 const hintModule=await WebAssembly.instantiate(await hints.arrayBuffer(),{mission_scene:engine,mission_view:{
  mission_prompt(p,n){
   if(n!==9)throw Error("Unexpected mission prompt");
   missionRows=new Float64Array(missionPolicy.memory.buffer,p,n);
  },
  mission_copy(p,n){copy+=decoder.decode(new Uint8Array(missionPolicy.memory.buffer,p,n),{stream:true});},
  mission_metric_text(p,n){missionMetricText+=decoder.decode(new Uint8Array(missionPolicy.memory.buffer,p,n));},
  mission_metric_integer(n){missionMetricText+=String(n);},
  mission_touch_copy(p,n){touchCopy+=decoder.decode(new Uint8Array(missionPolicy.memory.buffer,p,n),{stream:true});}
 }});
 missionPolicy=hintModule.instance.exports;
 missionPolicy._start();
 missionPolicy.mission_hud_copy();
 missionCopy=(copy+decoder.decode()).split("\n");
 missionPolicy.mission_hud_touch_labels();
 missionTouchCopy=(touchCopy+decoder.decode()).split("\n");
 if(!menuResponse.ok)throw Error("Menu presentation could not be downloaded.");
 menuPolicy=(await WebAssembly.instantiate(await menuResponse.arrayBuffer(),{menu_view:{
  text(slot,part,p,n){
   const text=decoder.decode(new Uint8Array(menuPolicy.memory.buffer,p,n));
   if(menuRows)(menuRows[slot]??=[])[part]=text;
   else menuText+=text;
  },
  integer(n){menuText+=String(n);}
 },menu_layout_view:hologramLayout.view,telemetry_view:{
  text(slot,p,n){visualTelemetrySlots[slot]+=decoder.decode(new Uint8Array(menuPolicy.memory.buffer,p,n));},
  integer(slot,n){visualTelemetrySlots[slot]+=String(n);},
  fuel_ratio(value){visualFuelRatio=value;}
 }})).instance.exports;
 menuPolicy._start();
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
  if(kind===2){engine.tick(0,0,dx,dy);worldVersion++;}
  else if(kind===1)engine.input_pointer(dx,dy,1);
  else engine.input_pointer(dx,dy,0);
 },applyThumb);
 if(!sessionResponse.ok)throw Error("Flight session could not be downloaded.");
 flightSession=(await WebAssembly.instantiate(await sessionResponse.arrayBuffer())).instance.exports.session;
 flightSession(1,0,Number(wosyHome),0);
 for(const key of ["camera_advance","camera_scrub","interface_command","interface_actions","context_action","interface_lens","mission_message","mission_target","mission_bearing","visor_alert","visor_alert_value","relay_part_descriptor","relay_part_focus","relay_part_take","cooling_latch_action","cooling_fixture_ready","cargo_cycle","cargo_scene","cargo_guidance","cargo_shell","cargo_cycle_action","cargo_compartment","cargo_event","opening_prop","scan_contacts","scan_value","spare_descriptor","world_use_ray","world_pick_blocked","world_pick_target","field_debris_count","field_debris","field_prop","field_focus","field_ready","field_grip","field_begin","field_event","field_event_strength","secondary_action","interception_guidance","power_part","power_reseat","power_action","avatar_object_pose","avatar_object_motion"])if(typeof engine[key]!=="function")throw Error("The station engine is missing "+key+".");
 avatarRig=bindAvatarRig(engine,produce=>{rigRow=null;produce();return rigRow;});engine._start();engine.celestial_profile();engine.material_profile();
 orbitalSun=skyArt.subarray(0,3);
 const sun=sunShader(skyArt);
 scene=program(vs(materialArt),fs(sun,materialArt));space=program(svs,sfs(sun,skyArt));skyCopy=program(svs,skyCopyFS);depth=program(depthVS(sun),depthFS);room=batch();hand=batch();hull=batch();networkHull=batch();hatchMesh=batch();
 // Standard Canvas2D text into existing WebGL; does not ask Chrome for
 // experimental HTML-in-Canvas. The independent world plaque startup remains exact.
 if(wosyHome)drawDrift=createDriftProjection(gl,program,view);
 if(!contactResponse.ok)throw Error("Contact presentation could not be downloaded.");
 contactInk=await createContactInk(gl,program,engine,await contactResponse.arrayBuffer());
 cartridgeArt=initCartridgeArt(gl,program,view);powerArt=createPowerModuleArt(gl,program,view);
 if(wosyHome){try{bootRenderer=createVisorBoot(gl,program);}catch(error){console.warn("Visor ignition unavailable",error);}}
 try{hologramControls=createHologramControls(gl,program);document.documentElement.dataset.wosyHologram="";}catch(error){console.warn("Hologram controls unavailable",error);}
 try{visorInstrument=createVisorInstrument(gl,program,{waypointPlacement:hologramLayout.waypoint});}
 catch{document.documentElement.dataset.orbitalInkFallback="unavailable";}
 pickEquipment=equipmentPicker(gl,program(vs(materialArt),pickFragment),meshes);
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
 gl.texImage3D(gl.TEXTURE_2D_ARRAY,0,gl.RGBA8,1,1,11,0,gl.RGBA,gl.UNSIGNED_BYTE,
   new Uint8Array([211,204,193,255,143,142,139,255,216,207,189,255,207,150,82,255,84,83,83,255,117,136,150,255,128,128,128,200,128,128,128,200,217,216,212,255,213,212,209,255,207,211,210,255]));
 gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
 const surfaces=new Image(), skinMap=new Image(), panelStamp=new Image(), pressureStamp=new Image(), fasciaStamp=new Image();
 const coat=new Image();
 let stationTextureSide=0,loadingSkin=false;
 function putLayers(source,start,rows,columns,side){
  const tile=document.createElement("canvas");tile.width=side;tile.height=side;
  const ctx=tile.getContext("2d");
  for(let i=0;i<rows*columns;i++){
   ctx.clearRect(0,0,side,side);
   ctx.drawImage(source,(i%columns)*side,Math.floor(i/columns)*side,side,side,0,0,side,side);
   gl.texSubImage3D(gl.TEXTURE_2D_ARRAY,0,0,0,start+i,side,side,1,gl.RGBA,gl.UNSIGNED_BYTE,tile);
  }
 }
 async function uploadSkin(){
  if(loadingSkin||stationTextureSide!==512||!skinMap.complete||skinMap.naturalWidth!==1024||skinMap.naturalHeight!==512)return;
  loadingSkin=true;
  try{
   await skinMap.decode();
   const options={premultiplyAlpha:"none",colorSpaceConversion:"none"};
   const maps=await Promise.all([0,512].map(x=>createImageBitmap(skinMap,x,0,512,512,options)));
   gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D_ARRAY,surfaceTexture);
   for(let i=0;i<2;i++){
    gl.texSubImage3D(gl.TEXTURE_2D_ARRAY,0,0,0,6+i,512,512,1,gl.RGBA,gl.UNSIGNED_BYTE,maps[i]);
    maps[i].close();
   }
   gl.generateMipmap(gl.TEXTURE_2D_ARRAY);armSurfaceReady=true;worldVersion++;
  }catch(e){loadingSkin=false;console.warn("Apollo material could not be loaded",e);}
 }
 surfaces.onload=()=>{
  const side=surfaces.width/3;
  if(!Number.isInteger(side)||surfaces.height!==2*side)return;
  gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D_ARRAY,surfaceTexture);
  gl.texImage3D(gl.TEXTURE_2D_ARRAY,0,gl.RGBA8,side,side,12,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
  putLayers(surfaces,0,2,3,side);gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
  gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  stationTextureSide=side;worldVersion++;uploadSkin();uploadStamp();uploadPressure();uploadFascia();uploadCoat();
 };
 function uploadStamp(){
  if(panelStampReady||stationTextureSide!==512||!panelStamp.complete||panelStamp.naturalWidth!==512||panelStamp.naturalHeight!==512)return;
  gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D_ARRAY,surfaceTexture);
  putLayers(panelStamp,8,1,1,512);gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
  panelStampReady=true;worldVersion++;
 }
 function uploadPressure(){
  if(pressureStampReady||stationTextureSide!==512||!pressureStamp.complete||pressureStamp.naturalWidth!==512||pressureStamp.naturalHeight!==512)return;
  gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D_ARRAY,surfaceTexture);
  putLayers(pressureStamp,9,1,1,512);gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
  pressureStampReady=true;worldVersion++;
 }
 function uploadFascia(){
  if(fasciaStampReady||stationTextureSide!==512||!fasciaStamp.complete||fasciaStamp.naturalWidth!==512||fasciaStamp.naturalHeight!==512)return;
  const tile=document.createElement("canvas"), ctx=tile.getContext("2d");
  gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D_ARRAY,surfaceTexture);
  // Write only the new layer's already-allocated mip chain, not all station materials.
  for(let mip=0, side=512;side>=1;mip++,side>>=1){
    tile.width=tile.height=side;
    ctx.drawImage(fasciaStamp,0,0,side,side);
    gl.texSubImage3D(gl.TEXTURE_2D_ARRAY,mip,0,0,10,side,side,1,gl.RGBA,gl.UNSIGNED_BYTE,tile);
  }
  fasciaStampReady=true;worldVersion++;
 }
 function uploadCoat(){
  if(hullCoatReady||stationTextureSide!==512||!coat.complete||coat.naturalWidth!==512||coat.naturalHeight!==512)return;
  const tile=document.createElement("canvas"),ctx=tile.getContext("2d");
  gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D_ARRAY,surfaceTexture);
  for(let mip=0,side=512;side>=1;mip++,side>>=1){
    tile.width=tile.height=side;
    ctx.drawImage(coat,0,0,side,side);
    gl.texSubImage3D(gl.TEXTURE_2D_ARRAY,mip,0,0,11,side,side,1,gl.RGBA,gl.UNSIGNED_BYTE,tile);
  }
  hullCoatReady=true;worldVersion++;
 }
 coat.onload=uploadCoat;
 coat.src=new URL("./hull-coat-wear.e794b130191905a7.webp",import.meta.url).href;
 fasciaStamp.onload=uploadFascia;
 pressureStamp.onload=uploadPressure;
 panelStamp.onload=uploadStamp;
 skinMap.onload=uploadSkin;
 surfaces.src=new URL("./surfaces.jpg?v=2",import.meta.url).href;
 skinMap.src=new URL("./apollo-material.png?v=2",import.meta.url).href;
 panelStamp.src=new URL("./thermal-panel.jpg?v=2",import.meta.url).href;
 pressureStamp.src=new URL("./pressure-skin.jpg",import.meta.url).href;
 fasciaStamp.src=new URL("./cargo-fascia.jpg?v=1",import.meta.url).href;
 fineEarth=earthDetail(gl,space.p,()=>{worldVersion++;skyDetailEpoch++;},(now,height)=>{
  const scanned=engine.globe_tiles(now,height)===1;
  return {row:tileRow,scanned};
 },engine.globe_request,engine.globe_retry);
 earthTexture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,earthTexture);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,1,1,0,gl.RGB,gl.UNSIGNED_BYTE,new Uint8Array([0,0,0]));
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
 let earthQuality=0;
 function loadEarth(source,quality){
  const earth=new Image();
  earth.onload=()=>{
   if(quality<=earthQuality)return;
  gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,earthTexture);
  const maxTexture=gl.getParameter(gl.MAX_TEXTURE_SIZE);
  let earthSource=earth;
  if(earth.width>maxTexture||earth.height>maxTexture){
   const smaller=document.createElement("canvas"), scale=maxTexture/Math.max(earth.width,earth.height);
   smaller.width=Math.round(earth.width*scale);smaller.height=Math.round(earth.height*scale);
   const context=smaller.getContext("2d");
   context.imageSmoothingQuality="high";context.drawImage(earth,0,0,smaller.width,smaller.height);earthSource=smaller;
  }
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,earthSource);
  gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
   earthQuality=quality;earthReady=1;worldVersion++;skyDetailEpoch++;
  };
  earth.src=source;
 }
 loadEarth(embeddedEarthPhoto,1);
 loadEarth(new URL("./earth.jpg?v=2",import.meta.url).href,2);
 starTexture=gl.createTexture();gl.activeTexture(gl.TEXTURE7);gl.bindTexture(gl.TEXTURE_2D,starTexture);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,1,1,0,gl.RGB,gl.UNSIGNED_BYTE,new Uint8Array([0,0,0]));
 moonTexture=gl.createTexture();gl.activeTexture(gl.TEXTURE9);gl.bindTexture(gl.TEXTURE_2D,moonTexture);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([150,128,128,255]));
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
 if(upgradedSky){
  const stars=new Image();
  stars.onload=()=>{
   gl.activeTexture(gl.TEXTURE7);gl.bindTexture(gl.TEXTURE_2D,starTexture);
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,stars);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.generateMipmap(gl.TEXTURE_2D);
   starReady=1;worldVersion++;
  };
  stars.src=new URL("./starfield.jpg?v=2",import.meta.url).href;
  const moon=new Image();
  moon.onload=()=>{
   gl.activeTexture(gl.TEXTURE9);gl.bindTexture(gl.TEXTURE_2D,moonTexture);
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,moon);
   moonReady=1;worldVersion++;
  };
  moon.src=new URL("./moon-relief.webp?v=1",import.meta.url).href;
 }
 configureShadow();engine.select_deck(1);engine.tick(0,0,0,0);
 const loadBakedArm=()=>fetch(new URL("./apollo-arm.bin?v=4",import.meta.url)).then(async r=>{
  if(!r.ok)throw Error("Apollo arm unavailable.");
  uploadArm(await r.arrayBuffer());
 }).catch(e=>console.warn(e.message));
 const installSuit=(body,isApollo=false)=>{
  apolloModelActive=isApollo;apolloBody=body;engine.select_arm(1);worldVersion++;hud();
 };
 const useDefaultSuit=()=>{
  try{installSuit(loadProceduralSuit(gl,avatarRig));}
  catch(e){console.warn("EVA equipment fallback: "+e.message);loadBakedArm();}
 };
 const bodyAsset=wantsApollo?loadApolloBody(gl,new URL("./apollo-body.glb?v=1",import.meta.url),avatarRig,sun+sunCompare+earthLightingShader(materialArt)):null;
 if(wosyHome){
  // Defer only the optional product opening. Attach rejection immediately
  // while the HTML texture is painting; no partial camera is ever presented.
  bodyAsset?.catch(()=>{});
 }else if(bodyAsset){
  bodyAsset.then(body=>installSuit(body,true)).catch(e=>{console.warn("Apollo body fallback: "+e.message);useDefaultSuit();});
 }else useDefaultSuit();
 if(wosyHome){
  const {initWosyWall,supportsWosyWall,HTML_IN_CANVAS_ERROR,bindPlaquePolicy,waitForPlaqueSuit}=await import("./wosy-wall-plaque-wosy.dc432f06dfe04c45.mjs");
  if(!supportsWosyWall(canvas,gl)){
   gameEntry.failed("html-in-canvas");
   throw Error(HTML_IN_CANVAS_ERROR);
  }
  try{
   const response=await fetch(new URL("./startup-plaque.4f150a3c4c263dd6.wasm",import.meta.url));
   if(!response.ok)throw Error("Plaque policy could not be downloaded.");
   plaquePolicy=await bindPlaquePolicy(await response.arrayBuffer(),coarseShadow);
   wosyWall=await initWosyWall(canvas,gl,program,view,()=>worldVersion++,{policy:plaquePolicy,focused:()=>Object.keys(plaqueActions).find(kind=>{const node=plaqueActions[kind];return !node.hidden&&(document.activeElement===node||node.matches(":hover"));})});}
  catch(error){$("wosy-opening-fallback").hidden=false;gameEntry.failed("plaque-art");throw error;}
  const words=plaquePolicy.words;
  describePlaque=()=>{
   const page=plaquePolicy.wasm.plaque_state(0,0,0,0,0);
   plaqueControls.textContent=words[page===0?3:4];
   plaqueSummary.textContent=(page===0?[words[10]+" "+words[0],words[1],words[2]]:
     [words[3],...Array.from({length:5},(_,i)=>words[11+i*2]+": "+words[12+i*2]),words[6]]).join(" ");
  };
  describePlaque();plaqueLink.textContent=words[8];plaqueLink.href=words[9];plaqueStart.textContent=words[5];
  try{installSuit(await waitForPlaqueSuit(bodyAsset),true);}
  catch(error){
   $("wosy-opening-fallback").hidden=false;
   gameEntry.failed("apollo");
   throw error;
  }
  try{
   const prop=await import("./apple-physical.8be8a7e494a085cf.mjs");
   appleRadius=engine.opening_prop(0,7);
   apple=await prop.initApple(gl,program,view,appleRadius);appleInView=prop.appleInView;
  }catch(error){console.warn("Opening apple unavailable: "+error.message);}
 }
 $("start").disabled=false;$("training").disabled=false;$("reentry").disabled=false;
 entryAwaitingFrame=gameEntry.start(which=>{
  flightSession(9,0,Number(wosyHome),0);reflectPhase();enter(which,true);
  // Turn the astronaut's real initial view toward the near-spawn wall.
  // Zero simulation time and no thrust: position and momentum are unchanged.
  engine.opening_attitude(Number(canvas.clientWidth/canvas.clientHeight<1.12));
  wallView=Array.from(frame.subarray(0,5));
  main.setAttribute("data-wosy-intro","");
  plaqueSummary.hidden=false;
  hud();
 });
 requestAnimationFrame(animate);
}catch(e){$("error").textContent=String(e.message);setOpeningFailure(String(e.message));gameEntry.failed();console.error(e);}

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
let missionMetricText="";
function updateNetworkHud(){
 warningObjective=0;
 markerOverride=0;
 if(!canPlay()||!active||!frame)return;
 const ptr=missionPolicy?.mission_hud_view(Number(coarseShadow),Number(interceptionPointerCaptured()),
    Number(Boolean(lastPickCamera)),Number(Boolean(cartridgeArt)),visual?.[38]??0,visual?.[39]??0,visual?.[40]??0,performance.now());
 if(!ptr)return;
 const row=missionRows;
 const read=i=>{
   missionMetricText="";
   return missionPolicy.mission_metrics_render(row[i],row[7],row[8])?missionMetricText:(missionCopy[row[i]]??"");
 };
 const set=(id,value)=>{
  const node=$(id);if(node.textContent!==value)text(id,value);
 };
 markerOverride=Number(Boolean(row[6]));
 warningObjective=row[1];
 set("objective",read(1));set("help",read(2));
 const short=read(3),prompt=[read(5),read(4)].filter(Boolean).join(" · ");
 set("compact-help",short);$("compact-help").hidden=!short;
 set("equipment-prompt",prompt);$("equipment-prompt").hidden=!prompt;
 set("exercise",read(0));
}

function updateNetworkVisor(){
 const bounds=canvas.getBoundingClientRect();
 const clip=lastPickCamera?.depthClip;
 warningText=[];warningPose=null;
 const proven=warningPolicy?.warning_packet(Number(active&&!pauseDialog.open),Number(canPlay()),Number(!document.hidden),
    Number(Boolean(clip)),clip?.[0]??0,clip?.[1]??0,bounds.height,warningObjective)??0;
 const visible=Boolean(proven);
 inkWarning=visible?{label:warningText[0],x:warningPose[2],y:warningPose[3],angle:warningPose[4]}:null;
 networkCue.hidden=!visible;
 if(!visible){if(!networkCue.hasAttribute("aria-hidden"))networkCue.setAttribute("aria-hidden","true");return;}
 if(networkCue.hasAttribute("aria-hidden"))networkCue.removeAttribute("aria-hidden");
 if(networkCueText.textContent!==warningText[1])networkCueText.textContent=warningText[1];
 if(networkCueIcon.textContent!==warningText[2])networkCueIcon.textContent=warningText[2];
 if(networkCueLabel.textContent!==warningText[0])networkCueLabel.textContent=warningText[0];
 networkCue.style.left=bounds.left+bounds.width*warningPose[0]+"px";
 networkCue.style.top=bounds.top+bounds.height*warningPose[1]+"px";
 networkCueIcon.style.transform="rotate("+warningPose[4]+"deg)";
}
const missionKeys=new Map([["KeyG",1],["KeyK",3],["KeyB",4],["KeyR",5]]);
function forwardMissionShortcut(intent){
 const receipt=missionPolicy?.mission_hud_shortcut(intent,Number(active&&canPlay()),Number(relayReadiness.ready()))??0;
 if(receipt===2)relayReadiness.request(relayReadiness.state()==="failed");
 if(receipt){updateNetworkHud();updateNetworkVisor();updateNetworkTouch();}
 return receipt;
}
window.addEventListener("keydown",e=>{
 if(e.repeat||e.altKey||e.ctrlKey||e.metaKey||e.target?.closest?.("button,input,dialog,textarea,[contenteditable]"))return;
 const intent=missionKeys.get(e.code);
 if(intent&&forwardMissionShortcut(intent))e.preventDefault();
 if(active&&canPlay())secondary.key(e);
});
window.addEventListener("keyup",e=>{if(e.code==="KeyG")forwardMissionShortcut(2);});
window.addEventListener("blur",()=>forwardMissionShortcut(2));
const networkTouch=document.createElement("div");
networkTouch.className="network-touch";networkTouch.hidden=true;
const touchButtons=[document.createElement("button"),document.createElement("button")];
const touchReceipts=new Int32Array(touchButtons.length);
const touchBindings=touchButtons.map((button,i)=>{
 button.type="button";networkTouch.append(button);
 return bindNetworkTouch(button,event=>{
  const result=missionPolicy?.mission_hud_apply_touch(event,Number(active&&canPlay()),frame?.[15]??0,i,touchReceipts[i],Number(relayReadiness.ready()))??0;
  if(result===2)relayReadiness.request(relayReadiness.state()==="failed");
  return result;
 },()=>{updateNetworkHud();updateNetworkVisor();updateNetworkTouch();});
});
document.body.append(networkTouch);
window.addEventListener("blur",()=>touchBindings.forEach(b=>b.end()));
function interceptionPointerCaptured(){return touchBindings.some(binding=>binding.holding());}
function updateNetworkTouch(){
 if(!missionPolicy)return;
 let any=false;
 for(let i=0;i<touchButtons.length;i++){
  const button=touchButtons[i];
  const packet=missionPolicy.mission_hud_touch(Number(active),frame?.[15]??0,i,Number(touchBindings[i].holding()));
  touchReceipts[i]=packet;button.hidden=packet===0;
  if(packet===0){touchBindings[i].end();continue;}
  const label=missionTouchCopy[packet>>>8&255]??"";
  if(button.textContent!==label)button.textContent=label;
  any=true;
 }
 networkTouch.hidden=!any;
}


const secondary=createSecondaryAction({engine:()=>engine,available:()=>active&&canPlay()&&!pauseDialog.open,
 refresh:()=>{worldVersion++;hud();updateNetworkHud();updateNetworkTouch();}});
for(const id of ["start","training","reentry"])$(id)?.addEventListener("click",soundSwitch.activate,{capture:true});
canvas.addEventListener("pointerdown",event=>{if(active&&canPlay()&&!pauseDialog.open)soundSwitch.activate(event);},{capture:true});
window.addEventListener("blur",()=>relayAudio.setActive(false));

const relayLoadPanel=document.createElement("div");
relayLoadPanel.className="relay-asset-state";relayLoadPanel.hidden=true;
const relayLoadText=document.createElement("output"),relayLoadRetry=document.createElement("button");
relayLoadText.setAttribute("aria-live","polite");
relayLoadRetry.type="button";relayLoadRetry.textContent="Retry debris load";
relayLoadPanel.append(relayLoadText,relayLoadRetry);document.body.append(relayLoadPanel);
function updateRelayReadiness(){
 const status=relayReadiness.state();
 const atCooling=active&&frame?.[15]===1&&engine.kit_status()===2&&engine.network_route(2)===1;
 relayLoadPanel.hidden=(status!=="loading"&&status!=="failed")||(!relayLocalEligible()&&!atCooling);
 relayLoadRetry.hidden=status!=="failed";
 const label=status==="failed"?"Debris unavailable. You can keep flying.":"Loading debris…";
 if(relayLoadText.textContent!==label)relayLoadText.textContent=label;
}
relayLoadRetry.addEventListener("click",()=>{
 if(!relayLoadPanel.hidden&&relayReadiness.state()==="failed"){relayReadiness.request(true);updateRelayReadiness();}
});
