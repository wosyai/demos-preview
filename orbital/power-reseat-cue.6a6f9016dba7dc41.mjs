// Formatting only. Guidance phase, metrics, wayfinding and action eligibility come from Wosy.
const centimetres=m=>Math.ceil(m*100-1e-8);
export function powerReseatCue(read,coarse){
 const phase=read(0);
 if(phase===1) return {objective:'Release the berth',help:'You’re tethered. Release berth before moving the module.',short:'Release berth to move the module.',prompt:''};
 const label=coarse?'Tap the socket latch.':'Press Space or click the latch.';
 if(phase===6)return {objective:'Socket aligned',help:'Module aligned and steady.',short:'Module aligned and steady.',prompt:label};
 const gap=centimetres(read(4));
 const speed=read(5).toFixed(2);
 const help=phase===2?'Move toward the socket.':
   phase===3?'Move around the obstruction for a clear view.':
   phase===4?'Bring the module within 6 cm.':
   phase===5?'Steady the module to 0.20 m/s or less.':'Follow the socket marker.';
 const short=phase===3?'Get a clear view of the socket.':help;
 return {objective:'Reseat the module',help,short,prompt:phase>=2?gap+' cm offset · '+speed+' m/s':''};
}
