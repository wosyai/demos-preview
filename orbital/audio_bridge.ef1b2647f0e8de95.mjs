export async function bindAudio({module,engine,device,continuousRelay=false,present=()=>{}}) {
 const names=["network_route","cargo_event","field_event","field_event_strength","suit_event","power_part","relay_effects"];
 let policy, target, nativeEventType;
 const scene=Object.fromEntries(names.map(name=>[name,(n)=>engine()[name](n)]));
 const instance=await WebAssembly.instantiate(module,{scene,audio_event:{unit_at:index=>nativeEventType.charCodeAt(index)},sound:{
   caption:(p,n)=>present(new TextDecoder().decode(new Uint8Array(policy.memory.buffer,p,n))),voices:device.voices,clock:device.clock,continuous:v=>device.setArc(v),
   pcm:(offset,p,count)=>{
    target.set(new Float32Array(policy.memory.buffer,p,count),offset);
   },
   cue:(k,p,s,id,h)=>Number(device.emit(k,p,s,id,h))
 }});
 policy=(instance.instance??instance).exports;policy.__original_main();
 device.setSynthesis?.({
  renderPlan(kind,rate,looping){
   const length=policy.audio_buffer_length(kind,rate,Number(looping));
   return {length,copyTo(channel){
    target=channel;
    try{policy.audio_render(kind,rate);}finally{target=null;}
   }};
  },
  unlock(type,trusted,repeat,activation){
   nativeEventType=type;
   try{return policy.audio_unlock(type.length,trusted,repeat,activation);}finally{nativeEventType=null;}
  },
  output:policy.audio_output,gain:policy.audio_gain,playback:policy.audio_playback,arcGain:policy.audio_arc_gain,masterGain:policy.audio_master_gain
 });
 return {sample:()=>policy.audio_sample(Number(continuousRelay)),reset:()=>{policy.audio_reset();device.reset();},
   switch:policy.audio_switch,preference:policy.audio_preference,mute:op=>Boolean(policy.audio_mute(op))};
}
export function bindSwitch({policy,audio,button,storage,invalidate=()=>{}}) {
 const key="wosy.orbital.soundMuted";let saved,pending=null;
 try{saved=storage?.getItem(key);}catch{}
 const apply=muted=>{audio.setMuted(muted);button.setAttribute?.("aria-pressed",String(Boolean(policy.preference(2,0,0))));invalidate();};
 apply(Boolean(policy.preference(0,saved?.length??0,saved?.charCodeAt(0)??0)));
 const activate=e=>{
  if(!policy.switch(0,+!!e?.isTrusted,+!!e?.repeat))return pending??Promise.resolve(!!policy.switch(3,0,0));
  audio.setActive(true);pending=Promise.resolve(audio.unlock(e)).then(ok=>!!policy.switch(1,+(ok===true),0),()=>!!policy.switch(1,0,0)).finally(()=>{pending=null;});return pending;
 };
 button.addEventListener("click",e=>{
  const outcome=policy.switch(2,+!!e.isTrusted,0);if(!(outcome&1))return;
  const muted=!!(outcome&2);apply(muted);
  try{storage?.setItem(key,String.fromCharCode(policy.preference(1,0,0)));}catch{}
  if(outcome&4)activate(e);
 });
 return {activate,ready:()=>!!policy.switch(3,0,0),enabled:()=>!policy.mute(-1)};
}
