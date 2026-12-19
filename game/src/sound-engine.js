// TAILWIND THIEF — sound-engine.js
// Procedural WebAudio: a puttering engine that follows the throttle, wind
// rush that follows airspeed, a bright chime for stolen wind, a ring bell,
// a stall buzzer and a soft thump for arrivals. No audio files, no network.

var TT = window.TT || (window.TT = {});

TT.sound = {
  ctx: null, engineOsc: null, engineGain: null, windGain: null, muted: false,

  start: function () {
    if (this.ctx || typeof window.AudioContext === 'undefined') return;
    try {
      var ctx = new window.AudioContext();
      this.ctx = ctx;
      this.engineOsc = ctx.createOscillator();
      this.engineOsc.type = 'sawtooth';
      var filter = ctx.createBiquadFilter();
      filter.type = 'lowpass'; filter.frequency.value = 420;
      this.engineGain = ctx.createGain(); this.engineGain.gain.value = 0;
      this.engineOsc.connect(filter); filter.connect(this.engineGain);
      this.engineGain.connect(ctx.destination);
      this.engineOsc.start();
      var noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      var data = noise.getChannelData(0);
      for (var i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      var src = ctx.createBufferSource(); src.buffer = noise; src.loop = true;
      var band = ctx.createBiquadFilter(); band.type = 'bandpass'; band.frequency.value = 900;
      this.windGain = ctx.createGain(); this.windGain.gain.value = 0;
      src.connect(band); band.connect(this.windGain); this.windGain.connect(ctx.destination);
      src.start();
    } catch (e) { this.ctx = null; }
  },

  update: function (pilot) {
    if (!this.ctx) return;
    var t = this.ctx.currentTime;
    var on = !this.muted;
    this.engineOsc.frequency.setTargetAtTime(52 + pilot.throttle * 88, t, 0.08);
    this.engineGain.gain.setTargetAtTime(on ? pilot.throttle * 0.055 : 0, t, 0.1);
    this.windGain.gain.setTargetAtTime(on ? Math.min(0.09, pilot.speed / 1400) : 0, t, 0.15);
  },

  tone: function (freq, dur, type, vol, slideTo) {
    if (!this.ctx || this.muted) return;
    var ctx = this.ctx, t = ctx.currentTime;
    var osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    gain.gain.setValueAtTime(vol || 0.12, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain); gain.connect(ctx.destination);
    osc.start(t); osc.stop(t + dur + 0.02);
  },

  steal: function (combo) {
    var base = 660 + Math.min(5, combo) * 90;
    this.tone(base, 0.16, 'triangle', 0.16);
    var self = this;
    setTimeout(function () { self.tone(base * 1.5, 0.22, 'triangle', 0.16); }, 70);
  },
  ring: function () { this.tone(1046, 0.35, 'sine', 0.14); this.tone(1568, 0.3, 'sine', 0.08); },
  stall: function () { this.tone(220, 0.28, 'square', 0.05, 180); },
  thump: function () { this.tone(84, 0.3, 'sine', 0.22, 44); },
  stolenBack: function () { this.tone(880, 0.4, 'triangle', 0.14, 330); },
  fanfare: function () {
    var notes = [523, 659, 784, 1046], self = this;
    notes.forEach(function (n, i) { setTimeout(function () { self.tone(n, 0.34, 'triangle', 0.15); }, i * 130); });
  }
};
