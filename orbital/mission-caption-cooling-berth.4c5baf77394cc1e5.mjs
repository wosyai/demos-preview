// Localize and place already-decided Wosy mission cues. No route or
// progression policy belongs in this browser adapter.
const sites={1:"Cooling",2:"Relay",3:"Power"};
export function missionCaption(packet,coarse,target,distance,coolingLatch=false,canisterLit=false,fillReady=false){
 const code=packet&255,mounted=packet>>8&3,job=packet>>12&3,reachable=Boolean(packet&(1<<14));
 const section="EVA / NETWORK SERVICE",name=sites[mounted],nearest=sites[packet>>10&3];
 const release=coarse?'Tap “Release berth”':'Shift+E to release',releasePrompt=release+".";
 const restore=coarse?'Tap “Install dish”':'Press R',start=coarse?'Tap “Start interception”':'Press B';
 const relayOperation=job===0?"dish dial":"dish lock";
 const nextRelay=reachable?"Use the "+relayOperation+" within reach.":release+", move closer to the "+relayOperation+", and dock again.";
 const row=(objective,help,short,prompt="",point=null)=>({section,objective,help,short,prompt,target:point});
 switch(code){
 case 1:return row("Maintenance complete","Power is restored. Stay at the berth to refill, or release to fly freely.","Power restored",coarse&&!mounted?"":releasePrompt);
 case 2:return row("Release from Kestrel","Kit secured. Use the console again to push outboard. The cooling station is your first stop.","Push off from the console",coarse?"Tap the highlighted console.":"Press Space at the console.");
 case 3:return row("Inbound debris",coarse?release+'. Hold “Hold to grab” when close and moving together, then thrust sideways.':"Release the berth. Hold G near the object, match its drift, then thrust sideways.","Release, grab, thrust sideways","Follow the visor warning.");
 case 4:return row("Relay dish missing",job===2?restore+" while docked to restore the dish.":nextRelay+" Then restore the dish while docked.",job===2?restore:"Repair the relay dish");
 case 5:return row(name+" berth secured","Use the same coupler again to refill propellant and oxygen.","Use the coupler to refill","Refill at the docked coupler.");
 case 6:return row("Service the relay",nextRelay+" For interception, release first and look down and outboard.","Adjust and lock the dish",releasePrompt);
 case 7:return row("Restore power","Seat the isolator, then throw the breaker.","Seat the isolator and throw the breaker",coarse?"Tap a service control within reach.":"Press Space at the service controls.");
 case 8:return row("Ready for the relay","The relay ring is outboard. Release the berth when ready.","Release for the next station",releasePrompt);
 case 9:return row("Ready for the power station","After Relay, follow the direction cue to Power and use its isolator and breaker.","Release for the next station",releasePrompt);
 case 10:return row("Deflect the debris","Thrust sideways to move the object away from the relay before letting go.","Thrust sideways",coarse?'Lift your finger to let go.':"Release G to let go.");
 case 11:return row("Relay dish missing","Return to the relay coupler. Dock, adjust the dish dial, and lock it before restoring the dish.","Dock at the relay for repair","Use the relay coupler within reach.",target);
 case 12:return row("Power station","Continue to the power station, or "+start.toLowerCase()+" for another pass.","Continue to Power",start+" for another pass.",target);
 case 13:return row("Relay interception","Check the open space below the berth. "+start+" when ready, follow the visor, and match the object's drift.",start,"Look below the relay.");
 case 14:return row("Inbound debris",coarse?'Match drift and hold “Hold to grab” when close.':"Match drift and hold G when close.","Hold to grab when close","Follow the visor warning.");
 case 15:return row(nearest+" station · "+Math.round(distance)+" m","Follow the visor to the marked station.","Transfer at 1×","",target);
 case 16:return row(nearest+" station · "+Math.round(distance)+" m","Slow down before selecting the coupler.","Slow for docking","",target);
 case 17:return row(nearest+" station · "+Math.round(distance)+" m","Get close to the front of the coupler and use it to dock.","Use the coupler","",target);
 case 18:return row("Collect the coolant cartridge","The filled cartridge is drifting out of the compartment. Approach gently and wait for the blue outline.","Collect cartridge",canisterLit?(coarse?"Tap the blue cartridge.":"Click the cartridge or press Space."):"Watch just below the lever as the cartridge coasts out.");
 case 19:return row("Seat the coolant cartridge","Fit the Kestrel cartridge into Cooling’s open socket.","Seat the cartridge",coarse?"Tap the socket.":"Press Space at the socket.",target);
 case 20:return row("Lock the coolant cartridge","Close the latch. Cooling restarts only when the cartridge is secured.","Lock the cartridge",coolingLatch?(coarse?'Tap “Lock cartridge”.':"Press Space to lock it."):"Move closer to the latch.",target);
 case 21:return row("Deliver the coolant cartridge","Take the cartridge to Cooling. Dock at the coupler, use it again to refill, then seat and lock the cartridge.","Deliver to Cooling","Dock with the front coupler.",target);
 case 22:return row("Return to Cooling","The cartridge is seated. Dock again to close its latch.","Return to lock it","Dock with the front coupler.",target);
 case 23:return mounted?row("Replacement dish missing","Release the berth. Look under the relay for the replacement dish among the loose equipment.","Explore below the relay",releasePrompt):row("Find the replacement dish","Look under the relay. Pick up the dish, not the keyboard.","Check the equipment below the relay",coarse?"Tap the dish when close.":"Press Space near the dish.");
 case 24:return mounted?row("Wrong part","The part on your suit is not the replacement dish. Release the berth to let it go.","Release to drop the wrong part",releasePrompt):row("Wrong part","Drop the keyboard and pick up the dish under the relay.","Ditch the keyboard",coarse?"Tap “Drop part”.":"Press Q to drop the keyboard.");
 case 25:return fillReady
  ?row("Fill the coolant cartridge","Use the blue control to pump coolant into the cartridge.","Use the blue fill control",coarse?"Tap the blue control.":"Click it or press Space.")
  :row("Approach the fill control","Follow the marker around the rail. The control lights blue when you can use it.","Get within reach of the fill control","Move closer until it lights blue.");
 case 26:return row("Filling coolant","Watch the coolant rise in the cartridge above the fill control.","Wait for the chamber to fill");
 case 27:return row("Open the cargo compartment","The cartridge is in the forward hatch. Use the adjacent release lever.","Use the forward release lever",coarse?"Tap it when blue.":"Click it or press Space within reach.");
 case 28:return row("Releasing the cartridge","Watch the port just below the lever. The cartridge will coast out slowly.","Watch the open compartment");
 case 29:return row("Transferring coolant","The cartridge is moving through the enclosed cargo tunnel. Follow it to the forward release lever.","Follow the tunnel to the forward lever.");
 case 30:return row("Clear the Kestrel","Cross the open lane beside the ship. Hold your depth until you clear the hull.","Strafe beside the hull");
 case 31:return row("Leave the Kestrel","Follow the marker around the outer edge before turning toward Cooling.","Fly past the outer edge");
 default:return null;
 }
}
export function coolingBerthInstructions(cue,stage,readiness,coarse){
 if(!cue||!((stage===19&&readiness===-102)||(stage===20&&readiness===-103)))return cue;
 const equipment=stage===19?"socket":"latch";
 return {...cue,help:"Release the berth. Move along the station front toward the marked "+equipment+", then dock again.",
  short:"Release and dock nearer the "+equipment+".",
  prompt:coarse?"Tap Release berth.":"Press Q to release the berth."};
}
