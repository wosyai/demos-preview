// Browser-only adapters for committed actions and sound. Game eligibility stays in Wosy.
const soundKey = "wosy.orbital.soundMuted";
export function createSoundSwitch({audio, button, storage, invalidate=()=>{}}) {
 let muted=false, ready=false, pending=null;
 try { muted=storage?.getItem(soundKey)==="1"; } catch {}
 const update=()=>{
  button.textContent=muted?"Enable suit sound":"Mute suit sound";
  button.setAttribute?.("aria-pressed",String(!muted));
  invalidate();
 };
 const remember=()=>{try {storage?.setItem(soundKey,muted?"1":"0");}catch{}};
 const activate=(event)=>{
  if(muted||ready||pending||!event?.isTrusted||event.repeat)return pending??Promise.resolve(ready);
  audio.setActive(true);
  // Call unlock in this trusted event, not in a later task/after the launch animation.
  pending=Promise.resolve(audio.unlock(event)).then(ok=>{ready=ok===true;return ready;},()=>false).finally(()=>{pending=null;});
  return pending;
 };
 audio.setMuted(muted);
 button.addEventListener("click",event=>{
  if(!event.isTrusted)return;
  muted=!muted;audio.setMuted(muted);remember();update();
  if(!muted)activate(event);
 });
 update();
 return {activate, enabled:()=>!muted, ready:()=>ready};
}
const secondaryName=["","Push off","Drop object","Drop part","Let go","Drop cartridge","Drop module"];
export function createSecondaryAction({engine, available, refresh=()=>{}}) {
 const query=()=>available()?engine()?.secondary_action?.(0)??0:0;
 const execute=(expected=0)=>{
  const code=query();
  if(!secondaryName[code]||(expected&&expected!==code))return 0;
  const result=engine()?.secondary_action?.(code)??0;
  if(result)refresh();
  return result;
 };
 const key=(event)=>{
  if(event.code!=="KeyQ"||event.repeat||event.altKey||event.ctrlKey||event.metaKey||event.target?.closest?.("button,input,select,textarea,dialog,[contenteditable]")||!query())return false;
  event.preventDefault();return execute()!==0;
 };
 return {query, execute, key, label:()=>secondaryName[query()]??""};
}
const cargoSound=[
 null,["detent","glove",.72],["valve","attached",.63],["valve","attached",.45],
 ["unlatch","glove",.78],["unlatch","attached",.52],["detent","glove",.53],
 ["unlatch","glove",.39],["impact","boot",.68],
];
const suitSound=[null,["detent","glove",.48],["unlatch","glove",.62],["detent","attached",.68],
 ["valve","attached",.70],["reattach","glove",.64],["detent","glove",.57],["valve","attached",.32],["impact","boot",.52]];
const fieldSound=[null,["impact","boot",.68],["detent","glove",.57],["unlatch","glove",.37]];
export function createCommittedSoundFeed(audio) {
 const previous=new Map();let serial=0;
 const replay=(source,entries)=>{
  const ready=[];
  for(const [id,stamp,cue] of entries){
   if(!Number.isSafeInteger(stamp)||stamp<0)continue;
   const key=source+":"+id,old=previous.get(key);
   previous.set(key,stamp);
   if(cue&&old!==undefined&&stamp>old)ready.push({stamp,cue});
  }
  for(const {cue} of ready.sort((a,b)=>a.stamp-b.stamp))audio.emit({...cue,serial:++serial});
 };
 const feed=(name,getter,kinds,strength)=>{
  if(!getter)return;
  const events=[];
  for(let i=1;i<kinds.length;i++){
   const [kind,path,fallback]=kinds[i];const q=strength?.(i);
   events.push([i,getter(i),{kind,path,strength:Number.isFinite(q)&&q>0?Math.min(1,q):fallback}]);
  }
  replay(name,events);
 };
 return { sample(engine,relay) {
  feed("cargo",engine?.cargo_event,cargoSound);
  feed("field",engine?.field_event,fieldSound,engine?.field_event_strength);
  feed("suit",engine?.suit_event,suitSound);
  if(engine?.power_part){
   const phase=engine.power_part(0),stamp=engine.power_part(8);
   const cue=[null,"detent","unlatch","impact","reattach","detent"][phase];
   replay("power",[["part",stamp,cue?{kind:cue,path:"glove",strength:.68}:null]]);
  }

  if(relay)replay("relay",[
    ["grab",relay.grab,{kind:"impact",path:"glove",strength:Math.min(1,relay.grabSpeed*3)}],
    ["arc",relay.arc,{kind:"arc",endpoint:220,energized:relay.powered,disconnected:relay.open,
      strength:Math.min(1,relay.force/45),path:relay.attached?"attached":"vacuum"}],
  ]);
 }};
}
