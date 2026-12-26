// Bunyi dijana terus dengan Web Audio API, jadi tiada fail audio untuk dimuatkan.
window.Sound = (() => {
  let ctx, master, on = true, step = 0;
  try { on = localStorage.getItem("nm-sound") !== "off"; } catch (e) {}
  function ready() {
    if (!on) return false;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch (e) {}
      ctx = new AC(); master = ctx.createGain(); master.gain.value = .6; master.connect(ctx.destination);
    }
    if (ctx.state !== "running") ctx.resume();
    return true;
  }
  function tone(f, at, len, level = .09, type = "sine", glide = 1) {
    const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (glide !== 1) o.frequency.exponentialRampToValueAtTime(f * glide, t + len);
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(level, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + len);
    o.connect(g).connect(master); o.start(t); o.stop(t + len + .05);
  }
  const bell = (f, at, len = .7) => { tone(f, at, len, .08); tone(f * 2.01, at, len * .5, .025); tone(f * 3.02, at, len * .3, .012); };
  const scale = [523.25, 587.33, 659.25, 783.99, 880, 1046.5];
  const sounds = {
    // setiap tekan naik satu not, supaya menekan butang terasa seperti melodi
    tap() { const f = scale[step++ % scale.length]; tone(f * .6, 0, .1, .1, "triangle", 1.7); bell(f, .04, .5); },
    play() { [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => bell(f, i * .08, .7)); },
    close() { [783.99, 587.33].forEach((f, i) => tone(f, i * .08, .25, .08, "triangle")); },
    light() { [1046.5, 1318.5, 1568, 2093].forEach((f, i) => bell(f, .12 + i * .07, .8)); },
    sunset() { [440, 554.37, 659.25].forEach((f, i) => tone(f, i * .1, 1.3, .06, "triangle")); },
    dark() { [987.77, 783.99, 1174.7].forEach((f, i) => bell(f * .5, i * .13, 1.4)); }
  };
  return {
    get on() { return on; },
    set(v) { on = v; try { localStorage.setItem("nm-sound", v ? "on" : "off"); } catch (e) {} },
    fire(name) { if (ready()) (sounds[name] || sounds.tap)(); }
  };
})();
