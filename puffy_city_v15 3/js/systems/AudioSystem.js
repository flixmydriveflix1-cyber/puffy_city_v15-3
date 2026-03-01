// ════════════════════════════════════════════════════════════════
//  AudioSystem.js — Ambient city soundtrack + SFX
// ════════════════════════════════════════════════════════════════
class AudioSystem {
  constructor() {
    this._ctx = null;
    this._masterGain = null;
    this._musicGain = null;
    this._sfxGain = null;
    this._ambGain = null;
    this._musicPlaying = false;
    this._muted = false;
    this._started = false;
    this._ambLoops = [];
    const start = () => {
      if (this._started) return;
      this._started = true;
      this._init();
      document.removeEventListener('click', start);
      document.removeEventListener('keydown', start);
      document.removeEventListener('touchstart', start);
    };
    document.addEventListener('click', start);
    document.addEventListener('keydown', start);
    document.addEventListener('touchstart', start);
  }

  _init() {
    try {
      this._ctx = new (window.AudioContext || window.webkitAudioContext)();
      this._masterGain = this._ctx.createGain();
      this._masterGain.gain.value = 0.75;
      this._masterGain.connect(this._ctx.destination);

      // Music bus — soft piano + pads
      this._musicGain = this._ctx.createGain();
      this._musicGain.gain.value = 0.28;
      this._musicGain.connect(this._masterGain);

      // Ambient bus — city noise, birds, traffic
      this._ambGain = this._ctx.createGain();
      this._ambGain.gain.value = 0.18;
      this._ambGain.connect(this._masterGain);

      // SFX bus
      this._sfxGain = this._ctx.createGain();
      this._sfxGain.gain.value = 0.55;
      this._sfxGain.connect(this._masterGain);

      setTimeout(() => {
        this._startAmbience();
        this._startRelaxingMusic();
      }, 1000);
    } catch(e) { console.warn('AudioSystem: Web Audio not available'); }
  }

  // ── Ambient city soundscape ──────────────────────────────────
  _startAmbience() {
    if (!this._ctx) return;
    // Continuous distant traffic hum
    this._cityHum();
    // Periodic city sounds
    this._scheduleCitySounds();
    // Birds chirping gently
    this._scheduleBirds();
  }

  _cityHum() {
    if (!this._ctx) return;
    // Low rumble of distant city
    const buf = this._ctx.createBuffer(1, this._ctx.sampleRate * 3, this._ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * 0.4;
    const src = this._ctx.createBufferSource();
    src.buffer = buf; src.loop = true;
    // Filter to make it a low distant hum
    const lp = this._ctx.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = 120; lp.Q.value = 0.5;
    const hp = this._ctx.createBiquadFilter();
    hp.type = 'highpass'; hp.frequency.value = 40;
    const g = this._ctx.createGain(); g.gain.value = 0.35;
    src.connect(hp); hp.connect(lp); lp.connect(g); g.connect(this._ambGain);
    src.start();
    // Wind swoosh layer
    const wBuf = this._ctx.createBuffer(1, this._ctx.sampleRate * 4, this._ctx.sampleRate);
    const wd = wBuf.getChannelData(0);
    for (let i = 0; i < wd.length; i++) {
      const env = 0.5 + 0.5 * Math.sin(i / (this._ctx.sampleRate * 0.8));
      wd[i] = (Math.random() * 2 - 1) * 0.3 * env;
    }
    const wSrc = this._ctx.createBufferSource();
    wSrc.buffer = wBuf; wSrc.loop = true;
    const wLp = this._ctx.createBiquadFilter();
    wLp.type = 'bandpass'; wLp.frequency.value = 800; wLp.Q.value = 0.3;
    const wg = this._ctx.createGain(); wg.gain.value = 0.12;
    wSrc.connect(wLp); wLp.connect(wg); wg.connect(this._ambGain);
    wSrc.start();
  }

  _scheduleCitySounds() {
    if (!this._ctx || !this._musicPlaying === false) {
      // Keep scheduling
    }
    const sounds = ['horn', 'distant_horn', 'rumble'];
    const play = () => {
      if (!this._ctx) return;
      const type = sounds[Math.floor(Math.random() * sounds.length)];
      const delay = 8 + Math.random() * 20;
      setTimeout(() => {
        if (type === 'horn') this._playHorn(0.7);
        else if (type === 'distant_horn') this._playHorn(0.3);
        else this._playRumble();
        play();
      }, delay * 1000);
    };
    play();
  }

  _playHorn(vol) {
    if (!this._ctx) return;
    const t = this._ctx.currentTime;
    const osc = this._ctx.createOscillator();
    const env = this._ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(220 + Math.random() * 80, t);
    env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(vol * 0.06, t + 0.05);
    env.gain.setValueAtTime(vol * 0.06, t + 0.3);
    env.gain.linearRampToValueAtTime(0, t + 0.5);
    const lp = this._ctx.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = 1200;
    osc.connect(lp); lp.connect(env); env.connect(this._ambGain);
    osc.start(t); osc.stop(t + 0.55);
  }

  _playRumble() {
    if (!this._ctx) return;
    const t = this._ctx.currentTime;
    const buf = this._ctx.createBuffer(1, this._ctx.sampleRate * 1.5, this._ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) {
      const env = Math.exp(-i / (this._ctx.sampleRate * 0.4));
      d[i] = (Math.random() * 2 - 1) * env;
    }
    const src = this._ctx.createBufferSource(); src.buffer = buf;
    const lp = this._ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 200;
    const g = this._ctx.createGain(); g.gain.value = 0.04;
    src.connect(lp); lp.connect(g); g.connect(this._ambGain);
    src.start(t);
  }

  _scheduleBirds() {
    if (!this._ctx) return;
    const chirp = () => {
      if (!this._ctx) return;
      const t = this._ctx.currentTime;
      const chirps = 2 + Math.floor(Math.random() * 4);
      for (let i = 0; i < chirps; i++) {
        const delay = i * (0.08 + Math.random() * 0.12);
        const osc = this._ctx.createOscillator();
        const env = this._ctx.createGain();
        const freq = 2200 + Math.random() * 1800;
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t + delay);
        osc.frequency.linearRampToValueAtTime(freq * 1.15, t + delay + 0.04);
        osc.frequency.linearRampToValueAtTime(freq, t + delay + 0.08);
        env.gain.setValueAtTime(0, t + delay);
        env.gain.linearRampToValueAtTime(0.035, t + delay + 0.01);
        env.gain.linearRampToValueAtTime(0, t + delay + 0.1);
        osc.connect(env); env.connect(this._ambGain);
        osc.start(t + delay); osc.stop(t + delay + 0.12);
      }
      setTimeout(chirp, (5 + Math.random() * 15) * 1000);
    };
    setTimeout(chirp, 3000);
  }

  // ── Relaxing ambient piano + pad music ───────────────────────
  _startRelaxingMusic() {
    if (!this._ctx || this._musicPlaying) return;
    this._musicPlaying = true;

    // Beautiful C major pentatonic — slow, dreamy
    // Chord progression: C - Am - F - G (loop, slow)
    const chords = [
      [48, 52, 55, 60],  // C maj
      [45, 48, 52, 57],  // Am
      [41, 45, 48, 53],  // F maj
      [43, 47, 50, 55],  // G maj
    ];

    // Gentle piano melody notes (slow, floating)
    const melody = [
      {n:72,d:1.8}, {n:71,d:0.6}, {n:69,d:1.2},
      {n:67,d:1.8}, {n:69,d:0.6}, {n:67,d:0.6}, {n:65,d:1.2},
      {n:64,d:1.8}, {n:65,d:0.6}, {n:67,d:1.2},
      {n:69,d:2.4}, {n:67,d:0.6}, {n:65,d:1.2},
    ];
    const barDur = melody.reduce((s, n) => s + n.d, 0);

    const noteToHz = n => 440 * Math.pow(2, (n - 69) / 12);

    // Piano-like tone: sine + slight detuned octave
    const playPianoNote = (midi, dur, vol, startT) => {
      const freq = noteToHz(midi);
      const osc1 = this._ctx.createOscillator();
      const osc2 = this._ctx.createOscillator();
      const env  = this._ctx.createGain();
      osc1.type = 'sine'; osc1.frequency.value = freq;
      osc2.type = 'triangle'; osc2.frequency.value = freq * 2.005; // slight octave detune
      env.gain.setValueAtTime(0, startT);
      env.gain.linearRampToValueAtTime(vol, startT + 0.015);
      env.gain.exponentialRampToValueAtTime(vol * 0.55, startT + dur * 0.3);
      env.gain.exponentialRampToValueAtTime(vol * 0.08, startT + dur * 0.85);
      env.gain.linearRampToValueAtTime(0, startT + dur);
      // Reverb-like: duplicate with slight delay
      const delay = this._ctx.createDelay(0.08); delay.delayTime.value = 0.06;
      const delayGain = this._ctx.createGain(); delayGain.gain.value = 0.28;
      osc1.connect(env); osc2.connect(env);
      env.connect(this._musicGain);
      env.connect(delay); delay.connect(delayGain); delayGain.connect(this._musicGain);
      osc1.start(startT); osc1.stop(startT + dur + 0.1);
      osc2.start(startT); osc2.stop(startT + dur + 0.1);
    };

    // Soft pad chord
    const playPad = (midiNotes, dur, startT) => {
      for (const midi of midiNotes) {
        const osc = this._ctx.createOscillator();
        const env = this._ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = noteToHz(midi);
        // Slow attack — very smooth fade in
        env.gain.setValueAtTime(0, startT);
        env.gain.linearRampToValueAtTime(0.025, startT + dur * 0.15);
        env.gain.setValueAtTime(0.025, startT + dur * 0.7);
        env.gain.linearRampToValueAtTime(0, startT + dur);
        osc.connect(env); env.connect(this._musicGain);
        osc.start(startT); osc.stop(startT + dur + 0.2);
      }
    };

    // Gentle bass note
    const playBass = (midi, dur, startT) => {
      const osc = this._ctx.createOscillator();
      const env = this._ctx.createGain();
      osc.type = 'sine'; osc.frequency.value = noteToHz(midi - 12);
      env.gain.setValueAtTime(0, startT);
      env.gain.linearRampToValueAtTime(0.04, startT + 0.08);
      env.gain.exponentialRampToValueAtTime(0.015, startT + dur * 0.6);
      env.gain.linearRampToValueAtTime(0, startT + dur);
      osc.connect(env); env.connect(this._musicGain);
      osc.start(startT); osc.stop(startT + dur + 0.1);
    };

    const loopMusic = () => {
      if (!this._musicPlaying || !this._ctx) return;
      const startT = this._ctx.currentTime + 0.05;
      const chordDur = barDur / chords.length;

      // Play chords + bass
      chords.forEach((chord, i) => {
        playPad(chord, chordDur, startT + i * chordDur);
        playBass(chord[0], chordDur, startT + i * chordDur);
      });

      // Play melody on top
      let mt = startT;
      for (const {n, d} of melody) {
        playPianoNote(n, d, 0.08, mt);
        mt += d;
      }

      setTimeout(loopMusic, (barDur - 0.2) * 1000);
    };

    loopMusic();
  }

  // ── SFX ───────────────────────────────────────────────────────
  playShoot() {
    if (!this._ctx) return;
    const t = this._ctx.currentTime;
    const osc = this._ctx.createOscillator();
    const env = this._ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(660, t);
    osc.frequency.exponentialRampToValueAtTime(80, t + 0.12);
    env.gain.setValueAtTime(0.3, t);
    env.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
    osc.connect(env); env.connect(this._sfxGain);
    osc.start(t); osc.stop(t + 0.14);
  }

  playExplosion() {
    if (!this._ctx) return;
    const t = this._ctx.currentTime;
    const buf = this._ctx.createBuffer(1, this._ctx.sampleRate * 0.6, this._ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random()*2-1)*Math.exp(-i/(this._ctx.sampleRate*0.1));
    const src = this._ctx.createBufferSource(); src.buffer = buf;
    const lp = this._ctx.createBiquadFilter(); lp.type='lowpass'; lp.frequency.value=600;
    const g = this._ctx.createGain(); g.gain.value = 0.7;
    src.connect(lp); lp.connect(g); g.connect(this._sfxGain); src.start(t);
    const osc2 = this._ctx.createOscillator();
    const env2 = this._ctx.createGain();
    osc2.frequency.setValueAtTime(180, t); osc2.frequency.exponentialRampToValueAtTime(35, t+0.5);
    env2.gain.setValueAtTime(0.25, t); env2.gain.exponentialRampToValueAtTime(0.001, t+0.5);
    osc2.connect(env2); env2.connect(this._sfxGain); osc2.start(t); osc2.stop(t+0.5);
  }

  playEngineRev() {
    if (!this._ctx) return;
    const t = this._ctx.currentTime;
    const osc = this._ctx.createOscillator();
    const env = this._ctx.createGain();
    osc.type = 'sawtooth'; osc.frequency.setValueAtTime(80, t);
    osc.frequency.linearRampToValueAtTime(160, t+0.1);
    osc.frequency.linearRampToValueAtTime(100, t+0.3);
    env.gain.setValueAtTime(0,t); env.gain.linearRampToValueAtTime(0.12, t+0.05);
    env.gain.linearRampToValueAtTime(0, t+0.3);
    osc.connect(env); env.connect(this._sfxGain); osc.start(t); osc.stop(t+0.3);
  }

  playCoinPickup() {
    if (!this._ctx) return;
    const t = this._ctx.currentTime;
    [880, 1108, 1320].forEach((f, i) => {
      const osc = this._ctx.createOscillator();
      const env = this._ctx.createGain();
      osc.type = 'sine'; osc.frequency.value = f;
      env.gain.setValueAtTime(0.18, t+i*0.08); env.gain.exponentialRampToValueAtTime(0.001, t+i*0.08+0.14);
      osc.connect(env); env.connect(this._sfxGain); osc.start(t+i*0.08); osc.stop(t+i*0.08+0.15);
    });
  }

  playCarHit() {
    if (!this._ctx) return;
    const t = this._ctx.currentTime;
    const buf = this._ctx.createBuffer(1, this._ctx.sampleRate*0.3, this._ctx.sampleRate);
    const d = buf.getChannelData(0);
    for(let i=0;i<d.length;i++) d[i]=(Math.random()*2-1)*Math.exp(-i/(this._ctx.sampleRate*0.06));
    const src = this._ctx.createBufferSource(); src.buffer=buf;
    const g = this._ctx.createGain(); g.gain.value=0.6;
    src.connect(g); g.connect(this._sfxGain); src.start(t);
  }

  toggleMute() {
    this._muted = !this._muted;
    if (this._masterGain) this._masterGain.gain.value = this._muted ? 0 : 0.75;
    return this._muted;
  }

  stopMusic() { this._musicPlaying = false; }
}

window.audioSystem = new AudioSystem();
