let ctx = null;
let master = null;
let on = false;

function build() {
  ctx = new (window.AudioContext || window.webkitAudioContext)();
  master = ctx.createGain();
  master.gain.value = 0;

  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 520;
  filter.Q.value = 0.6;
  filter.connect(master);
  master.connect(ctx.destination);

  [110, 164.81, 220, 329.63].forEach((freq, i) => {
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.value = freq;
    osc.detune.value = (i - 1.5) * 6;
    const g = ctx.createGain();
    g.gain.value = 0.22 / (i + 1);
    osc.connect(g);
    g.connect(filter);
    osc.start();
  });

  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.07;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 180;
  lfo.connect(lfoGain);
  lfoGain.connect(filter.frequency);
  lfo.start();
}

// Returns true when the sound is now on
export function toggleSound() {
  if (!ctx) build();
  on = !on;
  if (ctx.state === "suspended") ctx.resume();
  const t = ctx.currentTime;
  master.gain.cancelScheduledValues(t);
  master.gain.setTargetAtTime(on ? 0.25 : 0, t, 0.8);
  return on;
}