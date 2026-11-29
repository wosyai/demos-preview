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
const maxVoices = 5;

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
  let ctx, master, muted = false, active = true, disposed = false, highest = -1;
  const buffers = new Map(), lastCue = new Map(), voices = new Set(), arcs = new Set();
  try { muted = browser.localStorage?.getItem(preference) === "1"; } catch {}
  function silence() {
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
  function reset() { silence(); highest = -1; lastCue.clear(); arcs.clear(); }
  function emit(e) {
    if (!e || !Number.isSafeInteger(e.serial) || e.serial < 0 || e.serial <= highest) return false;
    highest = e.serial; // No replay after unlock, unmute, pause, or hand contact.
    if (e.kind === "arc") {
      if (!Number.isInteger(e.endpoint) || e.endpoint < 0 || e.endpoint > 65535 ||
          typeof e.energized !== "boolean" || typeof e.disconnected !== "boolean") return false;
      if (!e.energized || !e.disconnected) {
        arcs.delete(e.endpoint);
        return false;
      }
      if (arcs.has(e.endpoint)) return false;
      // Consume the onset even if inaudible, so later frames cannot replay it.
      arcs.add(e.endpoint);
    }
    const p = profiles.get(e.kind);
    if (!p || !active || muted || disposed || ctx?.state !== "running" ||
        (e.path !== "glove" && e.path !== "boot" && e.path !== "attached") ||
        !Number.isFinite(e.strength) || e.strength <= 0) return false;
    const t = ctx.currentTime;
    if (voices.size >= maxVoices || t - (lastCue.get(e.kind) ?? -Infinity) < p[4]) return false;
    const strength = clamp(e.strength, 0, 1), contact = e.path === "attached" ? .48 : 1;
    const src = ctx.createBufferSource(), gain = ctx.createGain();
    if (!buffers.has(e.kind)) buffers.set(e.kind, bufferFor(ctx, e.kind, p));
    src.buffer = buffers.get(e.kind);
    src.playbackRate.value = .89 + .18 * strength;
    gain.gain.value = .25 * Math.sqrt(strength) * contact;
    src.connect(gain).connect(master);
    src.onended = () => { voices.delete(src); src.disconnect(); gain.disconnect(); };
    voices.add(src); lastCue.set(e.kind, t); src.start();
    if (e.kind === "impact" && strength >= .45 && e.path !== "attached") {
      options.onHapticHint?.({ kind: "contact", strength, serial: e.serial });
    }
    return true;
  }
  async function dispose() {
    if (disposed) return;
    disposed = true; silence(); buffers.clear(); master?.disconnect();
    if (ctx && ctx.state !== "closed") await ctx.close();
  }
  return { unlock, emit, setMuted, setActive, reset, dispose };
}
