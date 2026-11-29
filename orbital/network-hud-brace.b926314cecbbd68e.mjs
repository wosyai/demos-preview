import {touchLabels as touch} from "./network-touch.6ca6cd14556e7af0.mjs";
const sites={
 1:{name:"Cooling",step:"Seat the cooling cartridge, then close its latch."},
 2:{name:"Relay",step:"Adjust the dish dial, then close its lock."},
 3:{name:"Power",step:"Seat the isolator, then throw the breaker."}
};
export function networkHud(route,debris,frame,shape,visible=()=>true,coarse=false,rehearsal=null){
 const [kit,stage,mounted,seen,refilled,relayJob,powerJob]=route;
 if(kit!==2)return null;
 const section="EVA / NETWORK SERVICE";
 const relayOperation=relayJob===0?"dish dial":"dish lock";
 const relayPoint=mounted===2&&relayJob<2?shape(2,relayJob+1):null;
 const relayInReach=relayPoint&&Math.hypot(...relayPoint.map((v,i)=>v-frame[i]))<=1.2&&visible(relayPoint);
 const release=coarse?'Tap “'+touch.release+'”':'Shift+E to release';
 const releasePrompt=coarse?release+'.':"Shift+E releases the berth.";
 const restore=coarse?'Tap “'+touch.repair+'”':'Press R';
 const rehearse=coarse?'Tap “'+touch.event+'”':'Press B';
 const relayNext=relayInReach?"Select the "+relayOperation+" within reach.":release+", move closer to the "+relayOperation+", then dock again.";

 if(powerJob===2&&relayJob===2&&!debris[7])return {section,objective:"Maintenance complete",help:"Power is restored. Stay at the berth to refill, or release to fly freely.",short:"Power restored",prompt:coarse&&!mounted?"":releasePrompt};
 if(stage===4)return {section,objective:"Release from Kestrel",help:"Kit secured. Select the console again to push outboard. The cooling station is your first stop.",short:"Push off from the console",prompt:coarse?"Tap the highlighted console.":"Click the highlighted console or press E."};
 if(mounted){
  const site=sites[mounted];
  if(mounted===2&&debris[0])return {section,objective:"Inbound debris",help:coarse?release+'. Press and hold “'+touch.reach+'” when close and moving together, then thrust sideways.':"Shift+E to release. Hold G to reach only when close and moving together, then thrust sideways to divert it.",short:coarse?release:"Release, hold G, thrust sideways",prompt:"Follow the visor warning."};
  if(mounted===2&&debris[7]){
   return {section,objective:"Relay dish missing",help:relayJob===2?restore+" while docked to restore the dish.":relayNext+(coarse?' Then tap “'+touch.repair+'” while docked.':" Then press R while docked to restore the dish."),short:relayJob===2&&coarse?restore:"Repair the relay dish",prompt:relayJob===2?(coarse?restore+".":"R restores the dish."):site.step};
  }
  if(!refilled)return {section,objective:site.name+" berth secured",help:"Select the same coupler again to refill propellant and oxygen.",short:"Select the coupler to refill",prompt:"Refill at the docked coupler."};
  if(mounted===2&&relayJob<2&&rehearsal!==null)return {section,objective:"Service the relay",help:relayNext+" For interception, release first and look down and outboard.",short:"Adjust and lock the dish",prompt:releasePrompt};
  if(mounted===2&&relayJob<2)return {section,objective:"Service the relay",help:relayNext+" "+rehearse+" while docked to rehearse a debris interception.",short:"Adjust and lock the dish",prompt:coarse?`${release} or tap “${touch.event}”.`:"Shift+E releases the berth; B starts the rehearsal."};
  if(mounted===3)return {section,objective:"Restore power",help:site.step,short:"Seat the isolator and throw the breaker",prompt:coarse?"Tap the service controls within reach.":"Click the service controls within reach."};
  return {section,objective:mounted===1?"Ready for the relay":"Ready for the power station",help:mounted===1?"The relay ring is outboard. Release the berth when ready.":"Clear the relay mast before flying to the fork-wing power station.",short:coarse?release:"Release for the next station",prompt:releasePrompt};
 }
 if(debris[12]>0&&!debris[7])return {section,objective:"Brace slipped",help:"The impact pushed you back. Match the object’s drift before reaching again.",short:"Match drift before reaching",prompt:debris[0]?"Still on a collision course.":""};
 if(debris[5]>0)return {section,objective:"Deflect the debris",help:"You have the object. Thrust sideways to move it away from the relay before letting go.",short:"Thrust sideways",prompt:coarse?'Lift your finger from “'+touch.reach+'” to let go.':"Release G to let go."};
 if(rehearsal!==null&&!mounted&&debris[7])return {section,objective:"Relay dish missing",target:shape(2),help:"Return to the relay coupler. Dock, adjust the dish dial and lock it before restoring the dish.",short:"Dock at the relay for repair",prompt:"Select the relay coupler within reach."};
 if(rehearsal&&mounted===0&&relayJob===2){
  const ready=shape(3);
  return {section,target:ready,objective:"Power station",help:"Continue to the power station, or "+rehearse+" for another pass.",short:"Continue to Power",prompt:rehearse+" for another pass."};
 }
 if(rehearsal&&mounted===0)return {section,objective:"Relay interception",help:"Check the open space below the berth. "+rehearse+" when ready; follow the visor and match the object's drift.",short:coarse?rehearse:"Press B when ready",prompt:"Look below the relay."};
 if(rehearsal!==null&&!mounted&&debris[0])return {section,objective:"Inbound debris",help:coarse?'Fly down into the open corridor and hold “'+touch.reach+'” while matching drift. Thrust sideways after the grab.':"Fly down into the open corridor and hold G while matching drift. Thrust sideways after the grab.",short:coarse?'Hold “'+touch.reach+'” while close':"Hold G while close",prompt:"Follow the visor warning."};
 if(coarse&&debris[0])return {section,objective:"Inbound debris",help:'Press and hold “'+touch.reach+'” when close and moving together. Thrust sideways to divert it.',short:'Hold “'+touch.reach+'”, then thrust sideways',prompt:"Follow the visor warning."};
 const next=seen===0?1:seen===1?2:(relayJob<2||debris[7])?2:3;
 const site=sites[next];
 const h=shape(next);
 const distance=Math.hypot(h[0]-frame[0],h[1]-frame[1],h[2]-frame[2]);
 const speed=Math.hypot(frame[5],frame[6],frame[7]);
 const near=distance<7;
 const help=near?(speed>.3?"Counterthrust to slow down before selecting the coupler.":"Get close to the front of the coupler and select it to dock."):"Fly toward the "+site.name.toLowerCase()+" station. Leave room to counterthrust; the suit does not brake automatically.";
 return {section,target:h,objective:site.name+" station · "+Math.round(distance)+" m",help,short:near?(speed>.3?"Slow for docking":"Select the coupler"): "Transfer at 1×",prompt:next===2&&debris[7]?"Return to repair the missing dish.":""};
}

export function navBearing(target,camera){
 const [x,y,z]=target.map((v,i)=>v-camera.eye[i]);
 const [a,b,c,d]=camera.basis, [r,s]=camera.roll;
 const qx=a*x+b*z,qz=-b*x+a*z,ey=c*y+d*qz,ez=-d*y+c*qz;
 const sx=r*qx+s*ey,sy=-s*qx+r*ey;
 if(ez>Math.max(Math.abs(sx),Math.abs(sy))*.4)return "Turn around";
 if(Math.abs(sx)<-ez*.14&&Math.abs(sy)<-ez*.14)return "Ahead";
 return Math.abs(sx)>Math.abs(sy)?(sx>0?"Look right":"Look left"):(sy>0?"Look up":"Look down");
}
