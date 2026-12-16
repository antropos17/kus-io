// ---------- music: a soft candy tune played by the same Web Audio as the sounds (no files, nothing to license) ----------
// Four chords in C (C, Am, F, G), one bar each, on a 16th-note grid scheduled a little ahead of the audio clock. The mood
// follows the game: the menu has bass and a marimba on the beat; a run adds drums, a busier marimba and an 8-bar whistle
// tune; the Big Cake plays faster in A minor with a kick on every beat. A mood changes on the next bar line, the level
// glides. «Музыка» in the settings and the sound button both silence it; a hidden page or a pause turns it down.
const TUNE = {
  bpm: { menu: 92, run: 104, boss: 118 },
  vol: { menu: 0.8, run: 0.75, boss: 1 }, // the level of each mood, before TUNE.gain
  gain: 0.5, // the music's bus under the sounds' own mix: about 9 LU under them, measured offline
  paused: 0.4, // a pause keeps it playing this much quieter
  ahead: 0.14, // seconds scheduled ahead of the audio clock
  tick: 30, // ms between scheduling passes
};
const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);
// chords as [root, third, fifth] above C3 (48); the boss's loop is Am, F, C, G
const TUNE_CH = {
  bright: [
    [48, 52, 55],
    [45, 48, 52],
    [41, 45, 48],
    [43, 47, 50],
  ],
  boss: [
    [45, 48, 52],
    [41, 45, 48],
    [48, 52, 55],
    [43, 47, 50],
  ],
};
// the whistle: 8 bars of [step in the bar, note, length in 16ths], in the C major pentatonic over the chords
const TUNE_MEL = [
  [
    [0, 76, 2],
    [2, 79, 2],
    [4, 84, 4],
    [8, 81, 2],
    [10, 79, 2],
    [12, 76, 4],
  ],
  [
    [0, 81, 2],
    [2, 79, 2],
    [4, 76, 4],
    [8, 72, 2],
    [10, 74, 2],
    [12, 76, 4],
  ],
  [
    [0, 77, 2],
    [2, 81, 2],
    [4, 84, 4],
    [8, 81, 2],
    [10, 79, 2],
    [12, 77, 4],
  ],
  [
    [0, 79, 4],
    [4, 74, 2],
    [6, 79, 2],
    [8, 74, 2],
    [10, 76, 2],
    [12, 74, 4],
  ],
  [
    [0, 79, 2],
    [2, 76, 2],
    [4, 79, 2],
    [6, 81, 2],
    [8, 79, 4],
    [12, 76, 2],
    [14, 74, 2],
  ],
  [
    [0, 72, 4],
    [4, 76, 2],
    [6, 81, 2],
    [8, 79, 4],
    [12, 76, 4],
  ],
  [
    [0, 81, 2],
    [2, 84, 2],
    [4, 81, 2],
    [6, 77, 2],
    [8, 79, 4],
    [12, 81, 4],
  ],
  [
    [0, 79, 6],
    [6, 74, 2],
    [8, 71, 2],
    [10, 74, 2],
    [12, 72, 4],
  ],
];
const ARP = [0, 1, 2, 3, 2, 1, 0, 2]; // the marimba's 8ths walk up the chord to the octave and back
const Tune = {
  bus: null,
  mood: 'menu', // what is playing
  want: 'menu', // what the game asks for; taken on the next bar line
  step: 0, // 16ths since the tune started
  next: 0, // audio time of the next 16th
  timer: 0,
  lvl: 0, // the level the bus is gliding to
  notes: 0, // notes scheduled, for the tests
  start() {
    // once the sounds' context exists (the first tap): its own bus into the sounds' mix, so the room and the limiter hold
    const ac = Sfx.ac;
    if (this.bus || !ac) return;
    this.bus = ac.createGain();
    this.bus.gain.value = 0.0001;
    const soft = ac.createBiquadFilter();
    soft.type = 'lowpass';
    soft.frequency.value = 5200; // a little rounder than the sounds, so they stay on top
    this.bus.connect(soft);
    soft.connect(Sfx.out);
    this.next = ac.currentTime + 0.1;
    this.timer = setInterval(() => this.run(), TUNE.tick);
  },
  level() {
    // the loudness the game wants right now, 0 for silence
    if (!Sfx.on || !SET.music || document.hidden) return 0;
    return TUNE.vol[this.want] * TUNE.gain * (paused || state === 'dead' ? TUNE.paused : 1);
  },
  run() {
    const ac = Sfx.ac;
    if (!ac || ac.state !== 'running') return;
    this.want = tuneMood();
    const lv = this.level(),
      now = ac.currentTime;
    if (Math.abs(lv - this.lvl) > 0.001) {
      this.lvl = lv;
      this.bus.gain.cancelScheduledValues(now);
      this.bus.gain.setTargetAtTime(Math.max(0.0001, lv), now, lv > 0 ? 0.6 : 0.25); // in softly, out a little quicker
    }
    if (this.next < now) this.next = now + 0.02; // a stall (a background tab, a long frame): start again from now, never catch up in a burst
    if (!lv && this.bus.gain.value < 0.002) {
      // silent: keep the clock going without making notes
      while (this.next < now + TUNE.ahead) this.adv();
      return;
    }
    while (this.next < now + TUNE.ahead) {
      this.play(this.step % 16, this.next);
      this.adv();
    }
  },
  adv() {
    this.step++;
    if (this.step % 16 === 0 && this.want !== this.mood) this.mood = this.want; // a new mood waits for the bar line
    this.next += 60 / TUNE.bpm[this.mood] / 4;
  },
  play(s, t) {
    // one 16th of the current mood at audio time t
    const m = this.mood,
      bar = Math.floor(this.step / 16),
      ch = (m === 'boss' ? TUNE_CH.boss : TUNE_CH.bright)[bar % 4],
      to = this.bus,
      sp = 60 / TUNE.bpm[m] / 4;
    // bass: the root on the downbeat and the half bar, the octave bounces on the off-beats of a run
    if (s === 0 || s === 8) this.bass(t, ch[0] - 12, sp * 3.2);
    if (m !== 'menu' && (s === 6 || s === 14)) this.bass(t, ch[0], sp * 1.2, 0.6);
    if (m === 'boss' && (s === 3 || s === 11)) this.bass(t, ch[2] - 12, sp * 1.2, 0.55);
    // marimba: quarters in the menu, 8ths in a run
    if (m === 'menu' ? s % 4 === 0 : s % 2 === 0) {
      const i = ARP[(s >> 1) % 8],
        n = i === 3 ? ch[0] + 12 : ch[i];
      this.mallet(t, n + 24, m === 'menu' ? 0.06 : s % 4 ? 0.035 : 0.05);
    }
    if (m === 'menu' && s === 0) this.mallet(t + sp * 0.5, ch[2] + 24, 0.03); // a little answer on the menu's first beat
    if (m === 'menu') return;
    // drums
    const kick = m === 'boss' ? s % 4 === 0 : s === 0 || s === 8 || (bar % 2 === 1 && s === 10);
    if (kick) {
      Sfx.tone(t, 'sine', 140, 42, 0.5, 0.16, 0.003, to);
      this.notes++;
    }
    if (s === 4 || s === 12) {
      Sfx.hiss(t, 1900, 1100, 0.9, 0.16, 0.1, 'bandpass', to); // a soft clap
      this.notes++;
    }
    if (m === 'boss' ? s % 2 === 1 : s % 4 === 2) {
      Sfx.hiss(t, 8000, 7000, 0.7, s % 4 === 2 ? 0.07 : 0.045, 0.035, 'highpass', to);
      this.notes++;
    }
    // the whistle, in a run only (the boss's drive has no room for it)
    if (m === 'run') for (const [at, n, len] of TUNE_MEL[bar % 8]) if (at === s) this.whistle(t, n, len * sp);
  },
  bass(t, n, dur, v = 1) {
    const f = midi(n);
    Sfx.tone(t, 'triangle', f, f, 0.42 * v, dur, 0.006, this.bus);
    Sfx.tone(t, 'sine', f * 0.5, f * 0.5, 0.25 * v, dur * 0.8, 0.006, this.bus); // the body under it
    this.notes++;
  },
  mallet(t, n, v) {
    // a marimba: a sine with a quick knock an octave and a fifth up
    const f = midi(n);
    Sfx.tone(t, 'sine', f, f, v * 2.2, 0.32, 0.003, this.bus);
    Sfx.tone(t, 'sine', f * 3, f * 3, v * 0.35, 0.05, 0.002, this.bus);
    this.notes++;
  },
  whistle(t, n, dur) {
    // a soft round lead with a slow vibrato that only comes in on the long notes
    const ac = Sfx.ac,
      f = midi(n),
      o = ac.createOscillator(),
      g = ac.createGain();
    o.type = 'triangle';
    o.frequency.setValueAtTime(f, t);
    if (dur > 0.3) {
      const lfo = ac.createOscillator(),
        lg = ac.createGain();
      lfo.frequency.value = 5.2;
      lg.gain.setValueAtTime(0, t);
      lg.gain.linearRampToValueAtTime(f * 0.012, t + dur * 0.6);
      lfo.connect(lg);
      lg.connect(o.frequency);
      lfo.start(t);
      lfo.stop(t + dur + 0.1);
    }
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.11, t + 0.025);
    g.gain.setValueAtTime(0.11, t + dur * 0.7);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.08);
    o.connect(g);
    g.connect(this.bus);
    o.start(t);
    o.stop(t + dur + 0.12);
    this.notes++;
  },
};
function tuneMood() {
  // what the game is doing, as a mood: the Big Cake on the field, a run, or anything else (menu, cards)
  if (state !== 'play' && state !== 'dead') return 'menu';
  if (!runActive && state === 'dead') return 'menu';
  for (const b of blobs) if (b.boss && b.alive) return 'boss';
  return 'run';
}
