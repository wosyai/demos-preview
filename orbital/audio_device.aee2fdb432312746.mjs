const preference = "wosy.arcade.audioMuted";
export function createSuitAudio(options = {}) {
  const browser = options.browser ?? globalThis;
  const createContext = options.createContext ?? (() => new browser.AudioContext());
  let synthesis, ctx, master, initialMute = false;
  const buffers = new Map(), voices = new Set();
  try { initialMute = browser.localStorage?.getItem(preference) === "1"; } catch {}
  const unlockEvents=["","pointerdown","pointerup","touchend","click","keydown"];
  const command=(op,x=0,y=0,z=0,level=0)=>synthesis?.output(op,+x,+y,+z,level)??0;
  const running=()=>ctx?.state==="running";
  let liveArc,liveArcGain,arcLoop;
  function bufferFor(kind,looping=false) {
    const plan=synthesis.renderPlan(kind,ctx.sampleRate,looping);
    const buffer=ctx.createBuffer(1,plan.length,ctx.sampleRate);
    plan.copyTo(buffer.getChannelData(0));
    return buffer;
  }
  function stopArc() {
    if (!liveArc) return;
    const src=liveArc,gain=liveArcGain;
    liveArc=liveArcGain=null;
    gain.gain.value=0;
    try { src.stop(); } catch {}
  }
  function setArc(level) {
    const effect=command(4,running(),!!liveArc,!!arcLoop,level);
    if(!effect){stopArc();return;}
    if(effect!==1){
      if(effect===3)arcLoop=bufferFor("arc",true);
      const src=ctx.createBufferSource(),gain=ctx.createGain();
      src.buffer=arcLoop;src.loop=true;gain.gain.value=0;
      src.connect(gain).connect(master);
      src.onended=()=>{src.disconnect();gain.disconnect();};
      liveArc=src;liveArcGain=gain;src.start();
    }
    liveArcGain.gain.value=synthesis.arcGain(level);
  }
  function silence() {
    stopArc();
    for (const s of [...voices]) { try { s.stop(); } catch {} }
  }
  function setMuted(value) {
    const muted=!!value,silent=command(0,muted);
    try { browser.localStorage?.setItem(preference, muted ? "1" : "0"); } catch {}
    if (master) master.gain.value = synthesis.masterGain(muted);
    if (silent) silence();
  }
  function setActive(value) {
    if(command(1,value))silence();
  }
  async function unlock(evt) {
    if(!command(3,unlockEvents.indexOf(evt?.type),!!evt?.isTrusted,
      !evt?.repeat&&browser.navigator?.userActivation?.isActive!==false))return false;
    try {
      if (!ctx) {
        ctx = createContext(); master = ctx.createGain();
        master.gain.value = synthesis.masterGain(command(7)); master.connect(ctx.destination);
      }
      if (ctx.state !== "running") await ctx.resume();
      return Boolean(command(6,running()));
    } catch { return false; }
  }
  const reset=silence;
  function emit(kind,contact,strength,serial,haptic) {
    const effect=command(5,running(),haptic);
    if(!effect)return 0;
    const src = ctx.createBufferSource(), gain = ctx.createGain();
    if (!buffers.has(kind)) buffers.set(kind, bufferFor(kind));
    src.buffer = buffers.get(kind);
    src.playbackRate.value = synthesis.playback(strength);
    gain.gain.value = synthesis.gain(strength,contact);
    src.connect(gain).connect(master);
    src.onended = () => { voices.delete(src); src.disconnect(); gain.disconnect(); };
    voices.add(src);  src.start();
    if (effect===2) {
      options.onHapticHint?.({ kind: "contact", strength, serial });
    }
    return true;
  }
  async function dispose() {
    if (!command(2)) return; silence(); buffers.clear(); master?.disconnect();
    if (ctx && ctx.state !== "closed") await ctx.close();
  }
  return { setSynthesis:api=>{synthesis=api;command(0,initialMute);}, clock:()=>ctx?.state==="running"?ctx.currentTime:-1, voices:()=>voices.size, unlock, emit, setArc, setMuted, setActive, reset, dispose };
}
