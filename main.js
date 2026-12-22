import { draw, obstacle } from "./world.js";
import { sound, tone, score, stinger, cue } from "./audio.js";
const $ = (id) => document.getElementById(id);
const touch = matchMedia("(pointer:coarse)").matches;
const tap = touch ? "Tap" : "Space";
const hold = touch ? "Hold" : "Hold space";
const dodge = touch ? "Swipe" : "Move";
const titles = ["", "Freefall", "Hotel 213", "Sleep Paralysis"];
const modes = ["Survival", "Endless", "Daily"];
const day = new Date().toISOString().slice(0, 10);
let seenIntro = false;
let memory = {};
try {
  memory = JSON.parse(localStorage.getItem("somnia-v2")) || {};
} catch {}
function save() {
  try {
    localStorage.setItem("somnia-v2", JSON.stringify(memory));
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
let fragments = 0,
  shields = 0,
  saved = 0,
  burst = 0,
  scare = 0,
  blink = 0,
  lastMove = -5;
let cover = false,
  coverTime = 0,
  covered = false;
let closeCalls = 0,
  unexpected = false,
  dying = false,
  lastPress = -2;
const speed = () => (stage === 3 || cover ? 1 : t < 0 ? 1.12 : 1.17 + 0.1 * ramp(t, 4, 23)) + Math.min(0.24, round * 0.06);
const dreamClock = () =>
  stage === 3
    ? 55 + Math.min(14.9, t * 0.75)
    : stage === 2
      ? (Math.max(0, t) * 29) / 30.7
      : 29 + t;
function attack() {
  scare = 1;
  stinger(stage);
  if (touch) navigator.vibrate?.([50, 44, 80]);
}
function collect() {
  fragments++;
  burst = 1;
  points += 250;
  cue("shard", lane * 0.65);
  if (fragments === 3) {
    fragments = 0;
    shields++;
    msg("Second chance earned");
  } else msg("Key " + fragments + "/3 · +250");
}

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
  modeButtons.forEach((el,i)=>el.setAttribute("aria-pressed",String(i===mode)));
  $("best").textContent = memory[key()]
    ? result(memory[key()]) + " · " + (memory[key() + "score"] || 0)
    : "—";
  $("home").querySelector("p").textContent = [
    "Stay below 180 BPM until dawn.",
    "Each night comes faster. How long can you last?",
    "One nightmare for everyone. A new one at midnight.",
  ][mode];
}
const modeButtons=[...$("modes").children];
modeButtons.forEach((button,index)=>button.onclick=()=>select(index-mode));
select(0);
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
    (secondary ? '<button id="back">Main menu</button>' : "");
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
      "<p>Move out of red lanes. Stay in the lane marked Safe. Jump the blue rope when the prompt turns green. Collect three gold keys for a second chance at 180 BPM.</p>",
    "Got it",
    () => {
      $("overlay").hidden = true;
      $("start").focus();
    },
  );
}
$("guide").onclick = guide;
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
  $("stage").classList.toggle("menu",!active);
  for (const id of ["home", "foot", "brand", "shade"])
    $(id).hidden = active;
  for (const id of ["play", "hud", "pause"]) $(id).hidden = !active;
  $("overlay").hidden = true;
}
function home() {
  seenIntro = false;
  $("stage").classList.remove("sunrise", "sky");
  playing = paused = false;
  stage = 0;
  scare = blink = burst = 0;
  lane = 0;
  impact = 0;
  breathing = 0;
  $("panic").style.opacity = 0;
  hp=72;
  updatePulse();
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
  $("stage").classList.remove("sunrise", "sky");
  sound(!muted);
  seed = mode === 2 ? Number(day.replaceAll("-", "")) : Date.now() >>> 0;
  model = mode === 2 ? null : memory.model;
  model ??= Array.from({ length: 3 }, () => [0, 0, 0]);
  previous = 0;
  points = 0;
  dying = false;
  saved = closeCalls = fragments = shields = 0;
  hp = 72;
  updatePulse();
  success = attempts = streak = panic = run = round = 0;
  playing = true;
  paused = false;
  ui(true);
  change(2);
  if(!matchMedia("(prefers-reduced-motion: reduce)").matches)
    $("stage").animate([{clipPath:"inset(50% 0)"},{clipPath:"inset(0 0)"}],{duration:590,easing:"cubic-bezier(.5,0,.23,1)"});
}
$("start").onclick = start;
function cut() {
  $("flash").animate([{ opacity: 0.28 }, { opacity: 0 }], { duration: 340 });
  tone(145, 28, 1.4, 0.8);
}
function change(n) {
  cover = covered = false;
  coverTime = 0;
  stage = n;
  t = n === 2 && round === 0 && !seenIntro ? -6 : 0;
  if (n === 2) seenIntro = true;
  $("stage").classList.toggle("sky", n === 1);
  scare = blink = burst = 0;
  unexpected = false;
  lastMove = lastPress = -5;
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
  $("hint").dataset.state = "";
  $("hint").textContent = "";
  $("lanes").hidden = n === 3;
  $("lanes").innerHTML = "";
  $("target").hidden = true;
  if (n !== 1) cut();
  if (n === 1) {
    cue("move");
    tone(42, 313, 1.45, 0.14);
  }
  if (t < 0) {
    tone(741, 740, 3.2, 0.12);
    tone(1107, 1105, 2.6, 0.065);
  }
  if (n > 1)
    for (let i = 0; i < 3; i++) tone(183, 52, 0.25, 0.6, 0.4 + i * 0.35);
  const beats =
    n === 1
      ? [4.4, 6.7, 9, 11.3, 13.4, 15.5, 17.35, 19, 20.8, 22.9]
      : [3.5, 5.8, 7.8, 9.45, 11, 16.85, 18.45, 20.35, 22, 23.55, 25.1, 26.95];
  const jumpBeat = random() < 0.5 ? 5 : 6;
  events = beats.map((at, index) => ({
    at,
    index,
    jump: index === 2 || index === jumpBeat || index === 9,
    hunt: index === 3 || index === 7 || index === 11,
    window:
      index === 0
        ? 2.55
        : n === 2 && index === 5
          ? 1.69
          : Math.min(2.22, at - beats[index - 1] - 0.06),
  }));
  if (n === 3) {
    $("chapter").textContent = "6:00 AM";
    $("level").textContent = "Dawn";
  }
}
function finish(win) {
  playing = false;
  if (win) {
    tone(741, 740, 3.2, 0.12);
    tone(1107, 1105, 2.6, 0.065);
    cue("dawn");
    $("stage").classList.add("sunrise");
  }
  if (win) run = 70;
  else if (mode !== 1) run = dreamClock();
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
      ? "Try today’s route again. A late dodge adds 300 points."
      : totals.some(Boolean)
        ? "The Witness expects you in the " + favorite + " lane."
        : "Watch the red lanes. Dodge before impact.";
  const remaining = 227 - Math.floor((227 * run) / 70);
  const summary = win
    ? "The lift bell was my alarm. I was awake."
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
      " BPM</span></div><div class='row'>Close calls<span>" +
      closeCalls +
      "</span></div><p>" +
      (win && closeCalls === 0
        ? "Dodge in the last 0.32 seconds for +300 each."
        : line) +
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
    $("hint").innerHTML = text ? "<span>" + text.replace(/Space|←|→/g,key=>"<kbd>"+key+"</kbd>") + "</span>" : "";
}
function harm(amount) {
  hp += amount;
  impact = 1;
  streak = 0;
  cue("miss", lane * 0.72);
  if ((event?.hunt || (stage === 3 && hp >= 130)) && !scare) attack();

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
  if (stage === 3 || cover || (stage === 2 && t > 27.3)) return;
  if (t < 0) t = 0;
  const to = Math.max(-1, Math.min(1, lane + direction));
  if (to === lane) return;
  if (event?.blocked.includes(lane)) lastMove = t;
  lane = to;
  cue("move", direction * 0.78);
}
function press() {
  if (held !== null || time - lastPress < 0.19) return;
  lastPress = time;
  if (stage === 3 && t < 3.75) return;
  if (stage === 3 && hits < 3) {
    if (phase >= 1.05 && phase <= 1.73) {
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
  if (stage !== 3 && !cover) {
    if (t < 0) t = 0;
    if (stage === 2 && t > 27.3) return;
    jump = 0.9;
    cue("move");
    if (event?.jump && !event.done && event.at - t <= 1.03) {
      event.done = true;
      clear();
      attempts++;
      if (event.at - t < 0.32) {
        points += 180;
        msg("Perfect · +180");
      }
      return;
    }
    if (event?.jump) {
      if (!event.done) msg("Jump again on green");
      return;
    }
  }
  held = time;
}
function release() {
  if (cover) {
    held = null;
    breathing = 0;
    return;
  }
  if (held === null) return;
  const duration = time - held;
  held = null;
  breathing = 0;
  if (duration < 0.25) return;
  if (duration >= 0.85 && duration <= 2.15 && (stage === 3 || recovery <= 0)) {
    hp = Math.max(60, hp - 15);
    recovery = 3.3;
    cue("breath");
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
          change(2);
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
  return playing && !paused && !dying;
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
    breathing = 0;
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
function spawn() {
  event = events.shift();
  const blocked = [];
  if (!event.jump) {
    const prediction = predict();
    const first = event.index === 0 ? 0 : prediction;
    blocked.push(first);
    if (event.index > 2 && !event.hunt && random() < 0.63) {
      const second = first === 0 ? (random() < 0.5 ? -1 : 1) : 0;
      const destination = -(first + second);
      if (mode === 2 || Math.abs(destination - lane) <= 1) blocked.push(second);
      else if (first !== 0) blocked.push(-first);
      else blocked.push(lane);
    }
    if (blocked.length === 1 && !event.hunt) {
      const safe = [-1, 0, 1].filter((i) => i !== first);
      event.relic = safe[Math.floor(random() * 2)];
    }
    if (event.hunt) cue("warning", first * 0.87);
  }
  event.blocked = blocked;
  obstacle(blocked, event.jump, event.relic, event.hunt);
}
function resolve() {
  if (!event.done) {
    attempts++;
    if (event.jump || event.blocked.includes(lane)) {
      harm(event.hunt ? 35 : 24);
      if (event.jump)
        msg(touch ? "Missed · Tap on green" : "Missed · Space on green");
    } else {
      clear();
      learn();
      if (event.relic === lane) collect();
      if (t - lastMove < 0.32) {
        points += 300;
        closeCalls++;
        msg("Close call · +300");
        burst = 1;
      } else if (event.hunt) msg("Escaped the Witness");
    }
  }
  event = null;
}
function lanes() {
  const html = [-1, 0, 1]
    .map((n) => {
      const state = event?.blocked.includes(n)
        ? "danger"
        : event?.relic === n
          ? "gold"
          : "";
      return '<em class="' + state + (lane === n ? " you" : "") + '"></em>';
    })
    .join("");
  if ($("lanes").innerHTML !== html) $("lanes").innerHTML = html;
}
function blackout(step) {
  if (!cover) {
    cover = true;
    cue("warning", -0.8);
    cancelInput();
    msg("It hears you");
  }
  const progress = ramp(t, 11.14, 14.85);
  if (held !== null || (pointer && !pointer.used)) coverTime += step;
  else if (!covered) coverTime = 0;
  covered = coverTime >= 1.05;
  blink = covered ? 0.94 : ramp(coverTime, 0, 1.05) * 0.9;
  $("target").hidden = covered;
  if (!covered)
    target(1.72 - 0.72 * coverTime, touch ? "Hold" : "Space", false);
  hint(covered ? "Hidden · Release" : hold + " to hide");
  if (progress >= 0.83) {
    attempts++;
    if (covered) {
      clear();
      hp = Math.max(60, hp - 10);
      msg("Unseen · −10 BPM");
      cue("breath");
    } else {
      harm(35);
      attack();
    }
    cancelInput();
    blink = 0;
    cover = false;
    unexpected = true;
    hint("");
    $("target").hidden = true;
  }
}
function travel(step) {
  const fall = stage === 1;
  const end = fall ? 26 : 30.7;
  if (t < 0) {
    if (t >= -3.4 && t - step < -3.4) cue("warning", -0.6);
    if (t >= -1.14 && t - step < -1.14) cue("miss");
    $("chapter").textContent = t < -3.7 ? "Hotel 213" : "";
    hint(
      t < -3.4
        ? "I checked in late. Room 213."
        : t < -1
          ? "Someone followed me out of the lift."
          : "Run!",
    );
    return;
  }
  if (!fall && t > 27.15) {
    if (t < 27.15 + step) {
      tone(170, 21, 2.3, 0.8);
      cue("miss");
      lane = 0;
      cancelInput();
    }
    $("lanes").hidden = true;
    $("target").hidden = true;
    hint(t < 28.5 ? "The floor gave way." : "");
    if (t >= end) change(1);
    return;
  }

  if (t >= end) {
    change(3);
    return;
  }
  if (fall && t >= 24.36 && !unexpected) {
    unexpected = true;
    attack();
  }
  if (!fall && !unexpected && t >= 11.14) {
    blackout(step);
    return;
  }
  if (!event && events.length && events[0].at - t <= events[0].window) spawn();
  $("target").hidden = true;
  let instruction = "";
  if (event) {
    const left = event.at - t;
    if(left < .25 && !event.passed){
      event.passed=true;
      cue("flyby",event.jump?0:Math.sign(event.blocked[0]-lane)*.86);
    }
    if (event.jump) {
      const jumpNow = left <= 1.03;
      instruction = event.done
        ? "Cleared"
        : jumpNow
          ? touch
            ? "Tap now"
            : "Space now"
          : fall
            ? "Get ready to rise"
            : "Get ready to jump";
      $("hint").dataset.state = event.done || jumpNow ? "safe" : "wait";
    } else if (event.blocked.includes(lane)) {
      const options = [-1, 0, 1].filter((n) => !event.blocked.includes(n));
      const destination = options.sort(
        (a, b) => Math.abs(a - lane) - Math.abs(b - lane),
      )[0];
      const direction = destination < lane ? "← Left" : "→ Right";
      const count = Math.abs(destination - lane) === 2 ? " twice" : "";
      instruction = (touch ? "Swipe " : "Move ") + direction + count;
      $("hint").dataset.state = "danger";
    } else {
      $("hint").dataset.state = "safe";
      instruction =
        event.relic === lane ? "Safe · Key ahead" : "Safe · Stay here";
    }
    if (left <= 0) resolve();
  }
  if (!event) {
    $("hint").dataset.state = "";
    if (!fall && t < 0.94)
      instruction = touch
        ? "Swipe left or right to dodge"
        : "← / → or A / D to dodge";
    if (fall && t < 1.8) instruction = "My suitcase fell past me.";
  }
  if (fall && t > 23.45) instruction = "";
  blink = fall ? ramp(t, end - 0.43, end) : 0;
  lanes();
  hint(instruction);
}
function ramp(value, start, end) {
  return Math.max(0, Math.min(1, (value - start) / (end - start)));
}
function paralysis(dt) {
  if (t < 2.65) {
    blink = ramp(t, 1.03, 1.4) * (1 - ramp(t, 1.47, 1.62));
    if (t > 1.53 && !unexpected) {
      unexpected = true;
      $("chapter").style.opacity = 0;
      attack();
    }
    return;
  }
  $("chapter").textContent = titles[3];
  $("chapter").style.opacity = t < 3.85 ? 1 : 0;
  threat = Math.min(1, 0.18 + (t - 2.65) / 16 + impact * 0.32);
  if (t >= 20) {
    hp = 180;
    return;
  }
  if (t < 3.75) {
    hint("I locked the door. It still got in.");
    return;
  }
  if (hits < 3) {
    phase += dt;
    if (phase > 1.73) {
      phase = 0;
      harm(12);
      attempts++;
    }
    target(Math.max(0.69, 2.25 - phase * 1.14), tap, phase >= 1.05);
    hint("Break free · " + hits + "/3 · " + tap + " on green");
  } else {
    $("target").hidden = true;
    hint(hold + " to breathe · " + (hits - 3) + "/2");
    blink = breathing * 0.86;
  }
}
function update(dt) {
  if (dying) {
    if (scare <= 0.08) finish(false);
    return;
  }
  const step = dt * speed();
  t += step;
  run += dt;
  if (t >= 0) hp += step * (stage === 3 ? 1.42 : 1.82);
  if (t > 1.6 || (stage === 2 && t >= 0)) $("chapter").style.opacity = 0;
  if (time > noticeUntil) $("notice").textContent = "";
  recovery -= dt;
  if (stage === 3) paralysis(step);
  else travel(step);
  if (!cover && held !== null && time - held > 0.22) {
    const d = time - held;
    breathing = Math.min(1, d);
    if (stage !== 3 && recovery > 0 && !event) hint("Catch your breath");
    else if (!event || (event.done && !event.jump)) {
      target(
        0.4 + Math.min(d, 0.85) * 0.7,
        d < 0.85 ? "Hold" : "Release",
        d >= 0.85 && d <= 2.15,
      );
      hint(d > 2.15 ? "Try again" : d >= 0.85 ? "Release now" : "Slow breath");
    }
  }
  const dawn = stage === 3 && t < 1.53;
  panic = Math.max(panic, hp);
  $("clock").textContent = dawn ? "6:00 AM" : displayTime(dreamClock());
  $("level").textContent = dawn
    ? "Dawn"
    : titles[stage] + " · " + points + " pts";
  updatePulse();
  $("stash").textContent =
    (shields ? "✦ " + shields + "   " : "") +
    "◆".repeat(fragments) +
    "◇".repeat(3 - fragments);
  $("chain").textContent = streak >= 2 ? streak + " clean" : "";
  $("panic").style.opacity = Math.min(
    0.75,
    impact * 0.63 +
      Math.max(0, (hp - 110) / 145) *
        (0.7 + 0.25 * Math.sin(time * hp * 0.105)),
  );
  if (hp >= 180 && shields && !(stage === 3 && t >= 20)) {
    shields--;
    saved++;
    hp = 129;
    burst = 1;
    cue("shard");
    msg("Key burned · 129 BPM");
  }
  if (hp >= 180) {
    dying = true;
    blink = 0;
    cancelInput();
    $("target").hidden = true;
    hint("");
    if (scare < 0.5) attack();
  }
}
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.12, (now - last) / 1000);
  last = now;
  if (!paused) {
    time += dt;
    if (
      pointer &&
      !pointer.used &&
      held === null &&
      pointer.isTouch &&
      time - pointer.down > 0.19 &&
      !(stage === 3 && hits < 3) &&
      !event?.jump
    )
      held = pointer.down;
    if (playing) update(dt);
    impact = Math.max(0, impact - dt * 2.25);
    jump = Math.max(0, jump - dt * speed());
    if (event?.jump && event.done && jump < 0.29) jump = 0.29;
    scare = Math.max(0, scare - dt * 1.36);
    burst = Math.max(0, burst - dt * 1.7);
    const silence =
      t < 0 || cover || (stage === 1 && t > 23.3) || (stage === 3 && t < 2.7);
    score(stage, hp, !playing, breathing, silence);
    draw({
      stage,
      t,
      time,
      lane,
      dt,
      scare,
      burst,
      pulse: hp,
      blink,
      cover,
      distance: event ? (event.at - t) * (stage === 1 ? 30 : 18) : -1,
      leap: Math.min(1, Math.sin((jump / 0.9) * Math.PI) * 1.65) * 2.55,
      impact,
      threat,
      breathing,
      look,
    });
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

function updatePulse(){
  $("bpm").textContent = Math.min(180, Math.ceil(hp));
  $("pulse").style.setProperty(
    "--position",
    Math.min(100, (hp - 60) / 1.2) + "%",
  );
  $("pulse").classList.toggle("high", hp >= 145);
  $("pulse").style.setProperty("--beat", 60 / hp + "s");
}
