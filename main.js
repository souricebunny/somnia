import { draw, obstacle } from "./world.js";
import { sound, tone, score } from "./audio.js";
const $ = (id) => document.getElementById(id);
const touch = matchMedia("(pointer:coarse)").matches;
const tap = touch ? "Tap" : "Space";
const hold = touch ? "Hold" : "Hold space";
const dodge = touch ? "Swipe" : "Move";
const titles = ["", "The Fall", "The Pursuit", "Sleep Paralysis"];
const modes = ["Survival", "Endless", "Daily"];
const day = new Date().toISOString().slice(0, 10);
let memory = {};
try {
  memory = JSON.parse(localStorage.getItem("somnia-v1")) || {};
} catch {}
function save() {
  try {
    localStorage.setItem("somnia-v1", JSON.stringify(memory));
  } catch {}
}
let stage = 0,
  playing = false,
  paused = false,
  mode = 0,
  muted = !!memory.muted;
let lane = 0,
  t = 0,
  time = 0,
  hp = 72,
  impact = 0,
  jump = 0,
  run = 0,
  round = 0;
let event = null,
  events = [],
  attempts = 0,
  success = 0,
  panic = 0,
  streak = 0;
let seed = 0,
  model,
  previous,
  threat = 0;
let held = null,
  recovery = 0,
  breathing = 0,
  noticeUntil = 0,
  phase = 0,
  hits = 0;
let points = 0;
let pointer = null,
  look = { x: 0, y: 0 };
function key() {
  return modes[mode] + (mode === 2 ? day : "");
}
function displayTime(seconds) {
  const m = 133 + Math.floor(Math.min(1, seconds / 70) * 227);
  return Math.floor(m / 60) + ":" + String(m % 60).padStart(2, "0") + " AM";
}
function result(seconds) {
  return mode === 1
    ? Math.floor(seconds / 60) + "m " + Math.floor(seconds % 60) + "s"
    : displayTime(seconds);
}
function select(delta) {
  mode = (mode + delta + 3) % 3;
  $("mode").textContent = modes[mode];
  $("best").textContent = memory[key()]
    ? result(memory[key()]) + " · " + (memory[key() + "score"] || 0)
    : "—";
  $("home").querySelector("p").textContent = [
    "Keep your heart steady. Make it to dawn.",
    "Survive repeating nights at increasing speed.",
    "One shared nightmare each day. Beat your best.",
  ][mode];
}
select(0);
$("prev").onclick = () => select(-1);
$("next").onclick = () => select(1);
function icon() {
  $("waves").setAttribute(
    "d",
    muted ? "M16 9l6 6m0-6-6 6" : "M16 8q4 4 0 8M19 5q7 7 0 14",
  );
  $("sound").setAttribute("aria-label", muted ? "Enable sound" : "Mute sound");
}
icon();
$("sound").onclick = () => {
  muted = !muted;
  memory.muted = muted;
  save();
  icon();
  sound(!muted);
};
function modal(title, body, label, callback, secondary) {
  cancelInput();
  $("overlay").hidden = false;
  $("panel").innerHTML =
    '<div class="eyebrow">SOMNIA</div><h2>' +
    title +
    "</h2>" +
    body +
    '<button class="primary" id="accept">' +
    label +
    "</button>" +
    (secondary ? '<button id="back">Back to bedroom</button>' : "");
  $("accept").onclick = callback;
  if (secondary) $("back").onclick = home;
  $("accept").focus({ preventScroll: true });
}
function guide() {
  const rows = touch
    ? [
        ["Switch lanes", "Swipe left / right"],
        ["Clear a barrier", "Tap"],
        ["Calm your pulse", "Hold, then release"],
      ]
    : [
        ["Switch lanes", "A / D or ← / →"],
        ["Clear a barrier", "Space"],
        ["Calm your pulse", "Hold space, release"],
      ];
  modal(
    "How to play",
    rows
      .map(([a, b]) => '<div class="row">' + a + "<span>" + b + "</span></div>")
      .join("") +
      "<p>Avoid red crosses. React when the rings meet. Between obstacles, hold until you see Release. At 180 BPM you wake up.</p>",
    "Got it",
    () => {
      $("overlay").hidden = true;
      $("start").focus();
    },
  );
}
$("help").onclick = $("guide").onclick = guide;
function pause() {
  if (!playing) return;
  paused = !paused;
  if (paused) {
    sound(false);
    modal(
      "Paused",
      "<p>" + titles[stage] + " · " + $("clock").textContent + "</p>",
      "Resume",
      pause,
      true,
    );
  } else {
    sound(!muted);
    $("overlay").hidden = true;
  }
}
$("pause").onclick = pause;
document.addEventListener("visibilitychange", () => {
  if (document.hidden && playing && !paused) pause();
});
function ui(active) {
  for (const id of ["home", "foot", "brand", "help", "shade"])
    $(id).hidden = active;
  for (const id of ["play", "hud", "pause"]) $(id).hidden = !active;
  $("overlay").hidden = true;
}
function home() {
  playing = paused = false;
  stage = 0;
  lane = 0;
  impact = 0;
  breathing = 0;
  $("panic").style.opacity = 0;
  ui(false);
  select(0);
  sound(false);
}
function random() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
}
// Online transition counts predict the destination given the last safe lane.
// Decay keeps the Witness responsive when a player changes tactics.
function predict() {
  const counts = model[previous + 1];
  if (mode === 2 || Math.max(...counts) < 1.7 || random() < 0.22)
    return Math.floor(random() * 3) - 1;
  return counts.indexOf(Math.max(...counts)) - 1;
}
function learn() {
  const row = model[previous + 1];
  for (let i = 0; i < 3; i++) row[i] = row[i] * 0.87 + (i === lane + 1 ? 1 : 0);
  previous = lane;
}
function start() {
  sound(!muted);
  seed = mode === 2 ? Number(day.replaceAll("-", "")) : Date.now() >>> 0;
  model = mode === 2 ? null : memory.model;
  model ??= Array.from({ length: 3 }, () => [0, 0, 0]);
  previous = 0;
  points = 0;
  hp = 72;
  success = attempts = streak = panic = run = round = 0;
  playing = true;
  paused = false;
  ui(true);
  change(1);
}
$("start").onclick = start;
function cut() {
  $("flash").animate([{ opacity: 0.6 }, { opacity: 0 }], { duration: 340 });
  tone(145, 28, 1.4, 0.8);
}
function change(n) {
  stage = n;
  t = 0;
  lane = 0;
  event = null;
  impact = jump = 0;
  phase = hits = threat = recovery = 0;
  cancelInput();
  look = { x: 0, y: 0 };
  $("level").textContent = titles[n];
  $("chapter").textContent = titles[n];
  $("chapter").style.opacity = 1;
  $("notice").textContent = "";
  $("hint").textContent = "";
  $("lanes").hidden = n === 3;
  $("lanes").innerHTML = "";
  $("target").hidden = true;
  cut();
  if (n > 1)
    for (let i = 0; i < 3; i++) tone(183, 52, 0.25, 0.6, 0.4 + i * 0.35);
  const count = n === 1 ? 7 : 8;
  const gap = n === 1 ? 3.15 : 3.05;
  events = Array.from({ length: count }, (_, i) => ({
    at: 5 + i * gap,
    jump: i === 2 || i === 5 || (i > 2 && random() < 0.24),
    index: i,
  }));
}
function finish(win) {
  playing = false;
  sound(false);
  if (win) run = 70;
  else if (mode !== 1) run = Math.min(run, 69.99);
  const best = memory[key()] || 0;
  const scoreKey = key() + "score";
  const record =
    run > best || (run === best && points > (memory[scoreKey] || 0));
  if (record) {
    memory[key()] = run;
    memory[scoreKey] = points;
  }
  if (mode !== 2) memory.model = model;
  save();
  const totals = [0, 1, 2].map((i) =>
    model.reduce((sum, row) => sum + row[i], 0),
  );
  const favorite = ["left", "middle", "right"][
    totals.indexOf(Math.max(...totals))
  ];
  const line =
    mode === 2
      ? "Today’s route stays the same."
      : totals.some(Boolean)
        ? "The Witness expects you in the " + favorite + " lane."
        : "Dodge the red crosses to survive longer.";
  const remaining = 227 - Math.floor((227 * run) / 70);
  const summary = win
    ? "You slept until dawn."
    : mode === 1
      ? "Survived " + result(run)
      : remaining + " dream minutes from dawn.";
  modal(
    win ? "6:00 AM" : mode === 1 ? "Awake" : displayTime(run),
    "<p>" +
      summary +
      " " +
      (record ? "New personal best." : "") +
      '</p><div class="row">Score<span>' +
      points +
      '</span></div><div class="row">Escapes<span>' +
      success +
      " / " +
      attempts +
      '</span></div><div class="row">Peak pulse<span>' +
      Math.ceil(panic) +
      " BPM</span></div><p>" +
      line +
      "</p>",
    "Fall asleep again",
    start,
    true,
  );
}
function msg(text) {
  $("notice").innerHTML = "<span>" + text + "</span>";
  noticeUntil = time + 1;
}
function hint(text) {
  if ($("hint").textContent !== text)
    $("hint").innerHTML = text ? "<span>" + text + "</span>" : "";
}
function harm(amount) {
  hp += amount;
  impact = 1;
  streak = 0;
  tone(165, 26, 0.65, 0.5, 0, "sawtooth");
  msg("+" + amount + " BPM");
  if (touch) navigator.vibrate?.(40);
}
function clear() {
  success++;
  streak++;
  points += 100 + Math.min(10, streak - 1) * 10;
  tone(230 + streak * 15, 500, 0.26, 0.14);
  if (streak % 3 === 0) {
    hp = Math.max(60, hp - 8);
    msg(streak + " clean · −8 BPM");
  }
}
function target(scale, label, ready) {
  $("target").hidden = false;
  $("action").textContent = label;
  $("ring").style.transform = "scale(" + scale + ")";
  $("ring").style.borderColor = ready ? "#aaffcd" : "#f6eee2";
  $("target").style.background = ready ? "#136449bd" : "#02101d91";
}
function move(direction) {
  if (stage === 3) return;
  lane = Math.max(-1, Math.min(1, lane + direction));
  tone(99, 61, 0.12, 0.15);
}
function press() {
  if (held !== null) return;
  if (stage === 3 && hits < 3) {
    if (phase >= 1.05 && phase <= 1.95) {
      attempts++;
      clear();
      hits++;
      phase = 0;
      hp = Math.max(65, hp - 6);
      msg(hits + " / 3");
    } else if (phase > 0.25) {
      harm(8);
      phase = 0;
      attempts++;
    }
    return;
  }
  if (event?.jump && !event.done && event.at - t > 0.75) {
    msg("Wait for green");
    return;
  }
  if (event?.jump && !event.done) {
    event.done = true;
    jump = 0.85;
    clear();
    attempts++;
    tone(80, 350, 0.38);
    return;
  }
  held = time;
}
function release() {
  if (held === null) return;
  const duration = time - held;
  held = null;
  breathing = 0;
  if (duration < 0.25) return;
  if (duration >= 0.85 && duration <= 2.15 && (stage === 3 || recovery <= 0)) {
    hp = Math.max(60, hp - 15);
    recovery = 4;
    tone(380, 196, 0.8, 0.25);
    msg("Steady · −15 BPM");
    if (stage === 3 && hits >= 3) {
      attempts++;
      clear();
      hits++;
      phase = 0;
      if (hits === 5) {
        if (mode === 1) {
          round++;
          hp = Math.max(70, hp - 25);
          change(1);
        } else finish(true);
      }
    }
  } else if (duration > 2.15 || duration < 0.85) msg("Release in the green");
}
function cancelInput() {
  pointer = null;
  held = null;
  breathing = 0;
}
function active() {
  return playing && !paused;
}
addEventListener("keydown", (e) => {
  if (e.repeat) return;
  if (e.code === "Escape" && playing) {
    pause();
    return;
  }
  if (!active()) return;
  if (e.code === "Space") {
    e.preventDefault();
    press();
  }
  if (["ArrowLeft", "KeyA"].includes(e.code)) move(-1);
  if (["ArrowRight", "KeyD"].includes(e.code)) move(1);
});
addEventListener("keyup", (e) => {
  if (e.code === "Space" && active()) release();
});
addEventListener("pointerdown", (e) => {
  if (!active() || !e.isPrimary || e.target.closest("button")) return;
  pointer = {
    x: e.clientX,
    y: e.clientY,
    used: false,
    down: time,
    isTouch: e.pointerType !== "mouse",
  };
  if (e.pointerType === "mouse") press();
});
addEventListener("pointermove", (e) => {
  if (!e.isPrimary) return;
  if (!touch && stage === 0)
    look = {
      x: (e.clientX / innerWidth - 0.5) * 0.36,
      y: (e.clientY / innerHeight - 0.5) * 0.2,
    };
  if (!pointer || pointer.used || !active()) return;
  const dx = e.clientX - pointer.x;
  if (Math.abs(dx) > 24 && stage !== 3) {
    pointer.used = true;
    held = null;
    move(Math.sign(dx));
  }
});
addEventListener("pointerup", (e) => {
  if (!pointer || !e.isPrimary || !active()) return;
  if (!pointer.used) {
    if (pointer.isTouch && held === null) press();
    release();
  }
  pointer = null;
});
addEventListener("pointercancel", cancelInput);
function travel() {
  if (t >= (stage === 1 ? 26 : 29)) {
    change(stage + 1);
    return;
  }
  if (!event && events.length && events[0].at - t < 2.68) {
    event = events.shift();
    const blocked = [];
    if (!event.jump) {
      let predicted = predict();
      if (event.index === 0) predicted = 0;
      blocked.push(predicted);
      if (event.index > 2 && random() < 0.55)
        blocked.push(predicted === 0 ? (random() < 0.5 ? -1 : 1) : 0);
    }
    event.blocked = blocked;
    obstacle(blocked, event.jump);
  }
  $("target").hidden = true;
  let instruction = "";
  if (event) {
    const left = event.at - t;
    if (event.jump && !event.done) {
      target(1 + Math.max(0, left - 0.5) * 0.74, tap, left <= 0.75);
      instruction = left <= 0.75 ? tap + " now" : "When the rings meet";
    } else if (event.blocked.includes(lane)) {
      const direction =
        lane === 1 || (event.blocked.includes(1) && lane === 0)
          ? "←"
          : lane === -1 || event.blocked.includes(-1)
            ? "→"
            : "←  →";
      instruction = dodge + "  " + direction;
    } else if (!event.jump)
      instruction =
        recovery <= 0 && left > 1.15 ? hold + " to breathe" : "Stay here";
    if (left <= 0) {
      if (!event.done) {
        attempts++;
        if (event.jump || event.blocked.includes(lane)) harm(26);
        else {
          clear();
          learn();
        }
      }
      event = null;
    }
  }
  const lanes = [-1, 0, 1]
    .map(
      (n) =>
        '<em class="' +
        (event?.blocked.includes(n) ? "danger " : "") +
        (lane === n ? "you" : "") +
        '"></em>',
    )
    .join("");
  if ($("lanes").innerHTML !== lanes) $("lanes").innerHTML = lanes;
  if (!instruction && t > 1.65 && recovery <= 0 && (!event || event.done))
    instruction = hold + " to breathe";
  hint(instruction);
}
function paralysis(dt) {
  threat = Math.min(1, t / 20);
  if (t >= 20) {
    hp = 180;
    return;
  }
  if (t < 1.8) return;
  if (hits < 3) {
    phase += dt;
    if (phase > 1.95) {
      phase = 0;
      harm(12);
      attempts++;
    }
    target(Math.max(0.65, 2.25 - phase * 0.93), tap, phase >= 1.05);
    hint("Break free · " + hits + "/3 · " + tap + " on green");
  } else {
    $("target").hidden = true;
    hint(hold + " to breathe · " + (hits - 3) + "/2");
  }
}
function update(dt) {
  const pace = 1 + Math.min(0.45, round * 0.08);
  const step = dt * pace;
  t += step;
  run += dt;
  hp += step * (stage === 3 ? 1.85 : 1.22);
  if (t > 1.6) $("chapter").style.opacity = 0;
  $("level").textContent = titles[stage] + " · " + points + " pts";
  if (time > noticeUntil) $("notice").textContent = "";
  recovery -= dt;
  if (stage === 3) paralysis(step);
  else travel();
  if (held !== null && time - held > 0.22) {
    const d = time - held;
    breathing = Math.min(1, d);
    if (stage !== 3 && recovery > 0) hint("Catch your breath");
    else if (!event?.jump || event.done) {
      target(
        0.4 + Math.min(d, 0.85) * 0.7,
        d < 0.85 ? "Hold" : "Release",
        d >= 0.85 && d <= 2.15,
      );
      hint(d > 2.15 ? "Try again" : d >= 0.85 ? "Release now" : "Slow breath");
    }
  }
  panic = Math.max(panic, hp);
  $("clock").textContent = displayTime(
    stage === 3 ? 55 + Math.min(14.9, t * 0.75) : t + (stage === 2 ? 26 : 0),
  );
  $("bpm").textContent = Math.ceil(hp);
  $("panic").style.opacity = Math.min(
    0.9,
    impact +
      Math.max(0, (hp - 105) / 110) *
        (0.7 + 0.25 * Math.sin(time * hp * 0.105)),
  );
  if (hp >= 180) finish(false);
}
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.12, (now - last) / 1000);
  last = now;
  if (!paused) {
    time += dt;
    if (pointer && !pointer.used && held === null && pointer.isTouch) {
      if (
        time - pointer.down > 0.19 &&
        !(stage === 3 && hits < 3) &&
        !event?.jump
      )
        held = pointer.down;
    }
    if (playing) update(dt);
    impact = Math.max(0, impact - dt * 2);
    jump = Math.max(0, jump - dt);
    score(stage, hp, !playing);
    draw({
      stage,
      t,
      time,
      lane,
      distance: event ? (event.at - t) * (stage === 1 ? 21 : 16) : -1,
      leap: Math.sin((jump / 0.85) * Math.PI) * 1.4,
      impact,
      threat,
      breathing,
      look,
    });
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
