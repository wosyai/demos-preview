// A renderer for committed Wosy events, not a contact detector or physics rule.
const preference = "wosy.arcade.audioMuted";
export function createSuitAudio(options = {}) {
  const browser = options.browser ?? globalThis;
  const createContext = options.createContext ?? (() => new browser.AudioContext());
  let synthesis, ctx, master, muted = false, active = true, disposed = false;
  const buffers = new Map(), voices = new Set();
  try { muted = browser.localStorage?.getItem(preference) === "1"; } catch {}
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
    if (!(level > 0) || !active || muted || disposed || ctx?.state !== "running") {
      stopArc(); return;
    }
    if (!liveArc) {
      if (!arcLoop) {
        arcLoop=bufferFor("arc",true);
      }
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
    muted = !!value;
    try { browser.localStorage?.setItem(preference, muted ? "1" : "0"); } catch {}
    if (master) master.gain.value = synthesis.masterGain(muted);
    if (muted) silence();
  }
  function setActive(value) {
    active = !!value;
    if (!active) silence();
  }
  async function unlock(evt) {
    if (!active || disposed || !evt?.isTrusted ||
        !["pointerdown","pointerup","touchend","click","keydown"].includes(evt.type) ||
        evt.repeat || browser.navigator?.userActivation?.isActive === false) return false;
    try {
      if (!ctx) {
        ctx = createContext(); master = ctx.createGain();
        master.gain.value = synthesis.masterGain(muted); master.connect(ctx.destination);
      }
      if (ctx.state !== "running") await ctx.resume();
      return ctx.state === "running" && !disposed;
    } catch { return false; }
  }
  // Call once on a new authoritative world epoch, never on each update.
  function reset() { silence();  }
  function emit(kind,contact,strength,serial,haptic) {
    if(!active||muted||disposed||ctx?.state!=="running")return 0;
    const src = ctx.createBufferSource(), gain = ctx.createGain();
    if (!buffers.has(kind)) buffers.set(kind, bufferFor(kind));
    src.buffer = buffers.get(kind);
    src.playbackRate.value = synthesis.playback(strength);
    gain.gain.value = synthesis.gain(strength,contact);
    src.connect(gain).connect(master);
    src.onended = () => { voices.delete(src); src.disconnect(); gain.disconnect(); };
    voices.add(src);  src.start();
    if (haptic) {
      options.onHapticHint?.({ kind: "contact", strength, serial });
    }
    return true;
  }
  async function dispose() {
    if (disposed) return;
    disposed = true; silence(); buffers.clear(); master?.disconnect();
    if (ctx && ctx.state !== "closed") await ctx.close();
  }
  return { setSynthesis:api=>{synthesis=api;}, clock:()=>ctx?.state==="running"?ctx.currentTime:-1, voices:()=>voices.size, unlock, emit, setArc, setMuted, setActive, reset, dispose };
}
