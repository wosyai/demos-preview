// A renderer for committed Wosy events, not a contact detector or physics rule.
const preference = "wosy.arcade.audioMuted";
const profiles = new Map(Object.entries({
  // fundamental Hz, second mode Hz, decay seconds, noise proportion, cooldown seconds
  impact:   [84, 217, .165, .32, .065],
  detent:   [470, 720, .045, .38, .035],
  valve:    [176, 326, .075, .56, .085],
  unlatch:  [312, 567, .092, .34, .09],
  reattach: [146, 368, .138, .24, .11],
  fracture: [124, 645, .18, .57, .16],
  arc:      [1370, 2290, .115, .82, .12],
}));
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));


function spark(t, start, duration, level) {
  const age = t - start;
  if (age < 0 || age >= duration) return 0;
  return level * Math.min(1, age / .00075, (duration - age) / .002)
    * Math.exp(-age * 90);
}

// Deterministic, short, mono, intentionally dry. No sample files or downloads.
function bufferFor(ctx, kind, [f0, f1, duration, grit]) {
  const rate = ctx.sampleRate, n = Math.ceil(duration * rate);
  const buf = ctx.createBuffer(1, n, rate), out = buf.getChannelData(0);
  let seed = f0, last = 0;
  for (let i = 0; i < n; i++) {
    const t = i / rate, progress = t / duration;
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    last += (kind === "arc" ? .7 : .25) * (seed / 2147483648 - 1 - last);
    const tone = .68 * Math.sin(2 * Math.PI * f0 * t) + .32 * Math.sin(2 * Math.PI * f1 * t);
    const onset = Math.min(1, t / .0015), tail = Math.min(1, (n - i - 1) / (.004 * rate));
    const burst = kind === "arc"
      ? spark(t, 0, .018, 1) + spark(t, .034, .013, .55) + spark(t, .071, .009, .23)
      : Math.exp(-14 * progress);
    const ring = kind === "arc" ? burst : Math.exp(-5 * progress);
    out[i] = ((1 - grit) * tone * ring + grit * last * burst) * onset * tail;
  }
  return buf;
}

export function createSuitAudio(options = {}) {
  const browser = options.browser ?? globalThis;
  const createContext = options.createContext ?? (() => new browser.AudioContext());
  let ctx, master, muted = false, active = true, disposed = false;
  const buffers = new Map(), voices = new Set();
  try { muted = browser.localStorage?.getItem(preference) === "1"; } catch {}
  let liveArc,liveArcGain,arcLoop;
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
        const one=bufferFor(ctx,"arc",profiles.get("arc"));
        // A repeating transducer sample with a silent seam. Web Audio runs it,
        // and the authoritative Wosy signal alone decides whether it exists.
        arcLoop=ctx.createBuffer(1,one.length*2,one.sampleRate);
        arcLoop.getChannelData(0).set(one.getChannelData(0));
      }
      const src=ctx.createBufferSource(),gain=ctx.createGain();
      src.buffer=arcLoop;src.loop=true;gain.gain.value=0;
      src.connect(gain).connect(master);
      src.onended=()=>{src.disconnect();gain.disconnect();};
      liveArc=src;liveArcGain=gain;src.start();
    }
    liveArcGain.gain.value=Math.min(.22,level);
  }
  function silence() {
    stopArc();
    for (const s of [...voices]) { try { s.stop(); } catch {} }
  }
  function setMuted(value) {
    muted = !!value;
    try { browser.localStorage?.setItem(preference, muted ? "1" : "0"); } catch {}
    if (master) master.gain.value = muted ? 0 : .65;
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
        master.gain.value = muted ? 0 : .65; master.connect(ctx.destination);
      }
      if (ctx.state !== "running") await ctx.resume();
      return ctx.state === "running" && !disposed;
    } catch { return false; }
  }
  // Call once on a new authoritative world epoch, never on each update.
  function reset() { silence();  }
  function emit(kind,contact,strength,serial,haptic) {
    const p = profiles.get(kind);
    if(!active||muted||disposed||ctx?.state!=="running")return 0;
    const src = ctx.createBufferSource(), gain = ctx.createGain();
    if (!buffers.has(kind)) buffers.set(kind, bufferFor(ctx, kind, p));
    src.buffer = buffers.get(kind);
    src.playbackRate.value = .89 + .18 * strength;
    gain.gain.value = .25 * Math.sqrt(strength) * contact;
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
  return { clock:()=>ctx?.state==="running"?ctx.currentTime:-1, voices:()=>voices.size, unlock, emit, setArc, setMuted, setActive, reset, dispose };
}
