// Browser I/O only. All selectors, budgets and event cursors belong to Wosy.
export async function bindAudio({module,engine,device,continuousRelay=false,present=()=>{}}) {
 const names=["network_route","cargo_event","field_event","field_event_strength","suit_event","power_part","relay_effects"];
 let policy, target, written;
 const kinds=["","detent","valve","unlatch","impact","reattach","arc","fracture"];
 const scene=Object.fromEntries(names.map(name=>[name,(n)=>engine()[name](n)]));
 const instance=await WebAssembly.instantiate(module,{scene,sound:{
   caption:(p,n)=>present(new TextDecoder().decode(new Uint8Array(policy.memory.buffer,p,n))),voices:device.voices,clock:device.clock,continuous:v=>device.setArc(v),
   pcm:(offset,p,count)=>{
    target.set(new Float32Array(policy.memory.buffer,p,count),offset);written=offset+count;
   },
   cue:(k,p,s,id,h)=>Number(device.emit(kinds[k],p,s,id,h))
 }});
 policy=(instance.instance??instance).exports;policy.__original_main();
 device.setSynthesis?.({
  renderPlan(kind,rate,looping){
   const id=kinds.indexOf(kind),length=policy.audio_buffer_length(id,rate,Number(looping)),pulse=policy.audio_buffer_length(id,rate,0);
   return {length,copyTo(channel){
    target=channel;written=0;
    try{while(written<pulse){policy.audio_buffer_chunk(id,written,rate);}}finally{target=null;}
   }};
  },
  gain:policy.audio_gain,playback:policy.audio_playback,arcGain:policy.audio_arc_gain,masterGain:policy.audio_master_gain
 });
 return {sample:()=>policy.audio_sample(Number(continuousRelay)),reset:()=>{policy.audio_reset();device.reset();},
   mute:op=>Boolean(policy.audio_mute(op))};
}
export function bindSwitch({policy,audio,button,storage,invalidate=()=>{}}) {
 const key="wosy.orbital.soundMuted";let saved=false,ready=false,pending=null;
 try{saved=storage?.getItem(key)==="1";}catch{}
 const apply=muted=>{audio.setMuted(muted);button.setAttribute?.("aria-pressed",String(!muted));invalidate();};
 apply(policy.mute(Number(saved)));
 const activate=e=>{
  if(policy.mute(-1)||ready||pending||!e?.isTrusted||e.repeat)return pending??Promise.resolve(ready);
  audio.setActive(true);pending=Promise.resolve(audio.unlock(e)).then(ok=>ready=ok===true,()=>false).finally(()=>{pending=null;});return pending;
 };
 button.addEventListener("click",e=>{if(!e.isTrusted)return;const muted=policy.mute(2);apply(muted);
  try{storage?.setItem(key,muted?"1":"0");}catch{}if(!muted)activate(e);});
 return {activate,ready:()=>ready,enabled:()=>!policy.mute(-1)};
}
