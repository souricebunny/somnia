let ctx, master, room, noise, air, cutoff, airVolume;
let beat = 0,
  next = 0,
  bar = 0,
  lastStage = -1,
  duck = 0;
function impulse() {
  const ir = ctx.createBuffer(2, ctx.sampleRate * 1.8, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const data = ir.getChannelData(c);
    for (let i = 0; i < data.length; i++)
      data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 4;
  }
  return ir;
}
export function sound(on) {
  if (!ctx && on) {
    ctx = new AudioContext();
    master = ctx.createGain();
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -14;
    limiter.ratio.value = 12;
    limiter.knee.value = 9;
    limiter.attack.value = 0.003;
    limiter.release.value = 0.25;
    master.connect(limiter).connect(ctx.destination);
    room = ctx.createConvolver();
    room.buffer = impulse();
    const wet = ctx.createGain();
    wet.gain.value = 0.34;
    room.connect(wet).connect(master);
    noise = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    air = ctx.createBufferSource();
    air.buffer = noise;
    air.loop = true;
    cutoff = ctx.createBiquadFilter();
    cutoff.type = "bandpass";
    airVolume = ctx.createGain();
    airVolume.gain.value = 0;
    air.connect(cutoff).connect(airVolume).connect(master);
    air.start();
  }
  if (ctx) {
    if (on) ctx.resume();
    master.gain.setTargetAtTime(on ? 0.67 : 0, ctx.currentTime, 0.018);
  }
}
function voice(source, duration, volume, delay, attack, pan, filter) {
  const start = ctx.currentTime + delay;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, start);
  g.gain.linearRampToValueAtTime(volume, start + attack);
  g.gain.exponentialRampToValueAtTime(0.00003, start + duration);
  const position = ctx.createStereoPanner();
  position.pan.value = pan;
  if (filter) source.connect(filter).connect(g);
  else source.connect(g);
  g.connect(position);
  position.connect(master);
  position.connect(room);
  source.start(start);
  source.stop(start + duration + 0.025);
}
export function tone(
  from,
  to,
  duration,
  volume = 0.3,
  delay = 0,
  type = "sine",
  attack = 0.015,
  pan = 0,
) {
  if (!ctx) return;
  const osc = ctx.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(from, ctx.currentTime + delay);
  osc.frequency.exponentialRampToValueAtTime(
    to,
    ctx.currentTime + delay + duration,
  );
  voice(osc, duration, volume, delay, attack, pan);
}
function hiss(
  frequency,
  end,
  duration,
  volume,
  pan = 0,
  attack = 0.01,
  delay = 0,
  q = 1.8,
) {
  const source = ctx.createBufferSource();
  source.buffer = noise;
  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.setValueAtTime(frequency, ctx.currentTime + delay);
  filter.frequency.exponentialRampToValueAtTime(
    end,
    ctx.currentTime + duration + delay,
  );
  filter.Q.value = q;
  voice(source, duration, volume, delay, attack, pan, filter);
}
export function stinger(kind) {
  if (!ctx) return;
  duck = ctx.currentTime + 0.83;
  const pitch = kind === 1 ? 1 : kind === 2 ? 0.63 : 1.28;
  tone(121, 23, 1.6, 0.98);
  hiss(2300, 75, 1.1, 0.62);
  for (let i = 0; i < 5; i++) {
    const delay = i * 0.024;
    tone(
      (184 + i * 19) * pitch,
      39 + i * 4,
      0.76,
      0.085,
      delay,
      "sawtooth",
      0.009,
      i * 0.43 - 1,
    );
    hiss((910 + i * 315) * pitch, 310, 1, 0.77, i * 0.46 - 1, 0.046, delay, 12);
  }
  tone(1390 * pitch, 497, 0.72, 0.072, 0.06, "triangle", 0.04, 0.45);
}
export function cue(name, pan = 0) {
  if (!ctx) return;
  if(name === "flyby"){
    hiss(275,2400,.33,.45,pan,.18);
    hiss(1600,90,.38,.37,pan,.046,.18);
    tone(126,37,.36,.21,.14,"triangle",.05,pan);
  }else if (name === "warning") {
    hiss(360, 2250, 0.95, 0.44, pan, 0.49);
    tone(83, 37, 0.59, 0.52, 0, "triangle", 0.01, pan);
  } else if (name === "shard") {
    for (let i = 0; i < 3; i++)
      tone(
        [660, 988, 1320][i],
        [660, 988, 1320][i],
        0.64,
        0.14,
        i * 0.063,
        "sine",
        0.012,
        pan,
      );
  } else if (name === "breath") hiss(880, 180, 0.84, 0.34, 0, 0.21);
  else if (name === "dawn") {
    for (let i = 0; i < 5; i++)
      tone(
        [146.83, 220, 277, 370, 440][i],
        [146.83, 220, 277, 370, 440][i],
        3.2,
        0.21,
        i * 0.17,
        "sine",
        0.25,
      );
  } else if (name === "miss") hiss(1700, 69, 0.55, 0.53, pan);
  else hiss(220, 1500, 0.37, 0.31, pan, 0.087);
}
export function score(stage, bpm, quiet, breathing, tension) {
  if (!ctx) return;
  const t = ctx.currentTime;
  if (lastStage !== stage) {
    lastStage = stage;
    bar = 0;
    next = t;
  }
  const pursuit = stage === 2;
  const silent = t < duck || quiet || tension;
  const strain = Math.max(0, (bpm - 80) / 100);
  cutoff.frequency.setTargetAtTime(
    stage === 1
      ? 372 + strain * 420 + 76 * Math.sin(t * 2)
      : pursuit
        ? 138
        : 260,
    t,
    0.16,
  );
  airVolume.gain.setTargetAtTime(
    silent ? 0.008 : stage === 1 ? 0.53 : 0.15 + breathing * 0.44,
    t,
    0.1,
  );
  if (silent) return;
  if (t >= beat) {
    beat = t + 60 / bpm;
    tone(91, 38, 0.185, 0.62);
    tone(78, 43, 0.149, 0.36, 0.162);
  }
  if (t < next) return;
  const n = bar++ % 32;
  const root = [36.71, 36.71, 38.89, 32.7][Math.floor(n / 8)];
  next = t + 30 / ((pursuit ? 169 : stage === 1 ? 151 : 69) + strain * 24);
  if (n % 8 === 0) {
    for (const detune of [0.995, 1.005]) {
      tone(
        root * detune,
        root,
        3.7,
        0.32,
        0,
        "triangle",
        0.37,
        detune > 1 ? 0.83 : -0.83,
      );
      tone(
        root * 3 * detune,
        root * 3,
        3.4,
        0.096,
        0,
        "triangle",
        0.69,
        detune > 1 ? -0.7 : 0.7,
      );
    }
    hiss(1400, 180, 2.6, 0.23, Math.sin(n), 0.38);
  }
  if (stage === 3) {
    if (n % 4 === 0)
      tone(n % 8 ? 466 : 440, 429, 2, 0.085, 0, "sine", 0.21, Math.sin(bar));
    if (n % 8 === 5) hiss(2900, 880, 1, 0.26, -0.94, 0.32);
    return;
  }
  const ratio = [2, 3, 4, 3, 2, 4.24, 4, 3][n % 8];
  if (pursuit || n % 2 === 0)
    tone(
      root * ratio,
      root * ratio * 0.98,
      0.41,
      0.18,
      0,
      "triangle",
      0.018,
      Math.sin(n) * 0.58,
    );
  if (n % 4 === 0 || (pursuit && n % 4 === 3)) {
    tone(111, 33, 0.34, 0.53);
    hiss(265, 68, 0.36, 0.36, n % 2 ? 0.48 : -0.48);
  }
  if (pursuit) {
    hiss(n % 2 ? 840 : 560, 117, 0.2, 0.32, n % 2 ? 0.67 : -0.67);
    if (n % 4 === 2) hiss(2200, 660, 0.31, 0.25);
  }
  if (n % 8 === 6 || n % 16 === 1) {
    tone(root * 12, root * 11.94, 1.8, 0.067, 0, "sine", 0.034, -0.45);
    tone(root * 12.17, root * 12, 1.8, 0.057, 0, "sine", 0.034, 0.45);
  }
}
