export async function bindAudio({module,engine,device,continuousRelay=false,present=()=>{}}) {
 const names=["network_route","cargo_event","field_event","field_event_strength","suit_event","power_part","relay_effects"];
 let policy, target;
 const kinds=["","detent","valve","unlatch","impact","reattach","arc","fracture"];
 const scene=Object.fromEntries(names.map(name=>[name,(n)=>engine()[name](n)]));
 const instance=await WebAssembly.instantiate(module,{scene,sound:{
   caption:(p,n)=>present(new TextDecoder().decode(new Uint8Array(policy.memory.buffer,p,n))),voices:device.voices,clock:device.clock,continuous:v=>device.setArc(v),
   pcm:(offset,p,count)=>{
    target.set(new Float32Array(policy.memory.buffer,p,count),offset);
   },
   cue:(k,p,s,id,h)=>Number(device.emit(kinds[k],p,s,id,h))
 }});
 policy=(instance.instance??instance).exports;policy.__original_main();
 device.setSynthesis?.({
  renderPlan(kind,rate,looping){
   const id=kinds.indexOf(kind),length=policy.audio_buffer_length(id,rate,Number(looping));
   return {length,copyTo(channel){
    target=channel;
    try{policy.audio_render(id,rate);}finally{target=null;}
   }};
  },
  output:policy.audio_output,gain:policy.audio_gain,playback:policy.audio_playback,arcGain:policy.audio_arc_gain,masterGain:policy.audio_master_gain
 });
 return {sample:()=>policy.audio_sample(Number(continuousRelay)),reset:()=>{policy.audio_reset();device.reset();},
   switch:policy.audio_switch,mute:op=>Boolean(policy.audio_mute(op))};
}
export function bindSwitch({policy,audio,button,storage,invalidate=()=>{}}) {
 const key="wosy.orbital.soundMuted";let saved=false,pending=null;
 try{saved=storage?.getItem(key)==="1";}catch{}
 const apply=muted=>{audio.setMuted(muted);button.setAttribute?.("aria-pressed",String(!muted));invalidate();};
 apply(policy.mute(Number(saved)));
 const activate=e=>{
  if(!policy.switch(0,+!!e?.isTrusted,+!!e?.repeat))return pending??Promise.resolve(!!policy.switch(3,0,0));
  audio.setActive(true);pending=Promise.resolve(audio.unlock(e)).then(ok=>!!policy.switch(1,+(ok===true),0),()=>!!policy.switch(1,0,0)).finally(()=>{pending=null;});return pending;
 };
 button.addEventListener("click",e=>{if(!policy.switch(2,+!!e.isTrusted,0))return;const muted=policy.mute(2);apply(muted);
  try{storage?.setItem(key,muted?"1":"0");}catch{}if(!muted)activate(e);});
 return {activate,ready:()=>!!policy.switch(3,0,0),enabled:()=>!policy.mute(-1)};
}
