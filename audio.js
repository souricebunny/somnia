let ctx,
  master,
  wind,
  bass,
  filter,
  beat = 0,
  step = 0;
export function sound(on) {
  if (!ctx && on) {
    ctx = new AudioContext();
    master = ctx.createGain();
    master.connect(ctx.destination);
    const noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const source = ctx.createBufferSource();
    source.buffer = noise;
    source.loop = true;
    filter = ctx.createBiquadFilter();
    wind = ctx.createGain();
    source.connect(filter).connect(wind).connect(master);
    source.start();
    bass = ctx.createOscillator();
    bass.type = "triangle";
    const volume = ctx.createGain();
    volume.gain.value = 0.09;
    bass.connect(volume).connect(master);
    bass.start();
  }
  if (ctx) {
    ctx.resume();
    master.gain.setTargetAtTime(on ? 0.58 : 0, ctx.currentTime, 0.03);
  }
}
export function tone(
  from,
  to,
  length,
  volume = 0.35,
  delay = 0,
  type = "sine",
) {
  if (!ctx) return;
  const o = ctx.createOscillator(),
    g = ctx.createGain(),
    t = ctx.currentTime + delay;
  o.type = type;
  o.frequency.setValueAtTime(from, t);
  o.frequency.exponentialRampToValueAtTime(to, t + length);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(volume, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + length);
  o.connect(g).connect(master);
  o.start(t);
  o.stop(t + length);
}
export function score(stage, bpm, quiet) {
  if (!ctx) return;
  const t = ctx.currentTime;
  filter.frequency.setTargetAtTime(stage === 1 ? 1450 + bpm * 4 : 520, t, 0.2);
  wind.gain.setTargetAtTime(quiet ? 0.015 : stage === 1 ? 0.62 : 0.17, t, 0.25);
  bass.frequency.setTargetAtTime(
    [55, 41, 36.71, 30.87][stage] + Math.sin(t) * 0.6,
    t,
    0.15,
  );
  if (quiet) return;
  if (t > beat) {
    beat = t + 60 / bpm;
    tone(95, 38, 0.19, 0.58);
    tone(76, 39, 0.15, 0.31, 0.16);
  }
  if (t > step) {
    step = t + (stage === 2 ? 30 : 120) / bpm;
    const note = [55, 58.27, 55, 73.42, 55, 82.41, 58.27, 55][
      Math.floor(t * 2) % 8
    ];
    tone(note, note * 0.98, stage === 2 ? 0.23 : 1.45, 0.16, 0, "triangle");
    if (stage === 3) tone(440, 425, 1.8, 0.038);
    if (stage === 2) tone(148, 48, 0.14, 0.24);
  }
}
