import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

const renderer = new T.WebGLRenderer({
  antialias: true,
  powerPreference: "high-performance",
});
document.querySelector("#stage").prepend(renderer.domElement);
const scene = new T.Scene();
const camera = new T.PerspectiveCamera(70, 1, 0.05, 185);
const room = new T.Group(),
  fall = new T.Group(),
  hall = new T.Group();
const gate = new T.Group();
scene.add(
  room,
  fall,
  hall,
  gate,
  new T.HemisphereLight(0xc3eaff, 0x473340, 1.6),
);
const glow = new T.PointLight(0xffbda3, 42, 16);
scene.add(glow);
const blueFog = new T.FogExp2(0x35617d, 0.015);
const darkFog = new T.FogExp2(0x351621, 0.03);
const still = new T.TextureLoader().load("./night.png", resize);
still.colorSpace = T.SRGBColorSpace;
const bedroom = new T.Mesh(
  new T.PlaneGeometry(1, 1),
  new T.MeshBasicMaterial({ map: still }),
);
room.add(bedroom);
bedroom.position.z = -12;
let aspect, portrait;
function resize() {
  aspect = innerWidth / innerHeight;
  portrait = aspect < 0.8;
  camera.aspect = aspect;
  camera.fov = portrait ? Math.min(107, 72 / aspect) : 74;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(
    Math.min(
      devicePixelRatio,
      Math.sqrt(2300000 / (innerWidth * innerHeight)),
      1.7,
    ),
  );
  renderer.setSize(innerWidth, innerHeight);
  const ratio = still.image ? still.image.width / still.image.height : 16 / 9;
  const height = 24 * Math.tan((camera.fov * Math.PI) / 360);
  const scale = Math.max(aspect / ratio, 1) * 1.045;
  bedroom.scale.set(height * scale * ratio, height * scale, 1);
  bedroom.position.x = -height * (scale * ratio - aspect) * 0.31;
}
addEventListener("resize", resize);
resize();

function texture(draw) {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  draw(c.getContext("2d"));
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}
const cube = new T.BoxGeometry();
const light = (color) => new T.MeshBasicMaterial({ color });
const solid = (color) => new T.MeshLambertMaterial({ color });
function box(parent, mat, x, y, z, w, h, d) {
  const mesh = new T.Mesh(cube, mat);
  mesh.scale.set(w, h, d);
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}
// Batch the stationary architecture by surface to keep mobile draw calls low.
function batch(group) {
  const surfaces = new Map();
  for (const mesh of group.children) {
    mesh.updateMatrix();
    if (!surfaces.has(mesh.material)) surfaces.set(mesh.material, []);
    surfaces
      .get(mesh.material)
      .push(mesh.geometry.clone().applyMatrix4(mesh.matrix));
  }
  group.clear();
  for (const [mat, parts] of surfaces)
    group.add(new T.Mesh(mergeGeometries(parts), mat));
}
const windows = Array.from(
  { length: 4 },
  () =>
    new T.MeshBasicMaterial({
      map: texture((c) => {
        c.fillStyle = "#091220";
        c.fillRect(0, 0, 512, 512);
        for (let x = 0; x < 512; x += 32)
          for (let y = 0; y < 512; y += 32) {
            c.fillStyle =
              Math.random() < 0.2
                ? ["#7eb0c0", "#e2ae78", "#afdfeb"][
                    Math.floor(Math.random() * 3)
                  ]
                : "#192d42";
            c.fillRect(x + 3, y + 4, 25, 19);
            c.fillStyle = "#0005";
            c.fillRect(x + 13, y + 4, 2, 19);
          }
      }),
    }),
);
const red = light(0xff4336),
  cold = light(0xcbfaff),
  iron = solid(0x111722);
for (let i = 0; i < 24; i++) {
  const angle = (i * Math.PI) / 2;
  const x = Math.round(Math.cos(angle)),
    y = Math.round(Math.sin(angle));
  const radius = 13 + Math.random() * 6;
  const tower = box(
    fall,
    windows[Math.floor(i / 4) % 4],
    x * radius + Math.random() * 3 - 1.5,
    y * radius + Math.random() * 3 - 1.5,
    -i * 1.5 - 68,
    13,
    13,
    160,
  );
  tower.rotation.z = 0.12 * Math.sin(i);
  box(
    fall,
    red,
    x * (radius - 6),
    y * (radius - 6),
    -i * 1.5 - 1,
    0.28,
    0.28,
    0.28,
  );
}
batch(fall);
const wall = new T.MeshLambertMaterial({
  map: texture((c) => {
    c.fillStyle = "#756858";
    c.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 32000; i++) {
      c.fillStyle = "rgba(10,7,6," + Math.random() * 0.3 + ")";
      c.fillRect(Math.random() * 512, Math.random() * 512, 2, 5);
    }
    for (let x = 0; x < 512; x += 24) {
      c.fillStyle = "#24150e22";
      c.fillRect(x, 0, 4, 512);
    }
    const g = c.createLinearGradient(0, 0, 0, 512);
    g.addColorStop(0, "#0008");
    g.addColorStop(0.4, "#0000");
    g.addColorStop(1, "#000d");
    c.fillStyle = g;
    c.fillRect(0, 0, 512, 512);
  }),
});
const wood = solid(0x38282c),
  floor = solid(0x372532),
  trim = solid(0x986a4e);
for (let i = 0; i < 10; i++) {
  const z = 6 - i * 10;
  box(hall, floor, 0, -2.12, z, 9, 0.25, 10);
  box(hall, wall, 0, 3.65, z, 9, 0.2, 10);
  box(hall, iron, 0, 3.42, z, 8.8, 0.24, 0.32);
  box(hall, i % 3 ? cold : red, 0, 3.26, z, 2.7, 0.08, 0.41);
  for (const s of [-1, 1]) {
    box(hall, wall, s * 4.5, 0.75, z, 0.3, 5.6, 10);
    box(hall, wood, s * 4.34, -1.15, z, 0.1, 1.7, 10);
    box(hall, trim, s * 4.27, -0.28, z, 0.12, 0.08, 10);
    box(hall, iron, s * 4.22, 0.13, z, 0.22, 4.25, 2.55);
    box(hall, wood, s * 4.09, 0.05, z, 0.1, 4.05, 2.2);
    box(hall, trim, s * 4, -0.23, z + 0.85, 0.18, 0.2, 0.17);
    box(hall, red, s * 4, 0.26, z - 1.35, 0.08, 0.32, 0.09);
    box(hall, trim, s * 3.7, -1.98, z, 0.075, 0.02, 10);
    box(hall, iron, s * 2, -1.99, z, 0.04, 0.02, 10);
    box(hall, iron, s * 3, 3.28, z, 0.16, 0.18, 10);
  }
}
batch(hall);

const hazard = new T.MeshBasicMaterial({
  map: texture((c) => {
    c.fillStyle = "#240c12";
    c.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 15000; i++) {
      c.fillStyle = "rgba(255,70,30," + Math.random() * 0.15 + ")";
      c.fillRect(Math.random() * 512, Math.random() * 512, 2, 5);
    }
    c.lineWidth = 18;
    c.strokeStyle = "#ff4b37";
    c.strokeRect(3, 3, 506, 506);
    c.shadowColor = "#ff2300";
    c.shadowBlur = 42;
    c.lineWidth = 34;
    c.beginPath();
    c.moveTo(155, 155);
    c.lineTo(357, 357);
    c.moveTo(357, 155);
    c.lineTo(155, 357);
    c.stroke();
  }),
});
hazard.fog = false;
const bars = [-1, 0, 1].map((x) =>
  box(gate, hazard, x * 2.6, 0, 0, 2.52, 4, 0.45),
);
const sparks = [];
for (let i = 0; i < 160; i++) {
  const x = Math.random() * 25 - 12.5,
    y = Math.random() * 24 - 12;
  sparks.push(x, y, 0, x - 0.014, y - 0.34, 0);
}
const rain = new T.LineSegments(
  new T.BufferGeometry().setAttribute(
    "position",
    new T.Float32BufferAttribute(sparks, 3),
  ),
  new T.LineBasicMaterial({
    color: 0x9edbff,
    transparent: true,
    opacity: 0.11,
  }),
);
room.add(rain);
rain.position.z = -6;

const rail = box(gate, iron, 0, -0.93, 0, 9, 2.15, 0.65);
const lip = box(gate, cold, 0, 0.18, 0, 9, 0.09, 0.7);
export function obstacle(blocked, jump) {
  bars.forEach((b, i) => (b.visible = blocked.includes(i - 1)));
  rail.visible = lip.visible = jump;
}
const witness = new T.Group();
scene.add(witness);
const black = light(0x020305);
function limb(x, y, w, h, r = 0) {
  const mesh = new T.Mesh(new T.SphereGeometry(1, 12, 10), black);
  mesh.position.set(x, y, 0);
  mesh.scale.set(w, h, w);
  mesh.rotation.z = r;
  witness.add(mesh);
  return mesh;
}
limb(0, 0.5, 0.38, 0.83);
limb(0.08, 1.55, 0.235, 0.34, 0.32);
limb(0, 1.18, 0.15, 0.33);
for (const s of [-1, 1]) {
  limb(0.23 * s, -1, 0.145, 1.2, 0.05 * s);
  limb(0.49 * s, 0.44, 0.12, 0.82, s * 0.17);
  limb(0.68 * s, -0.86, 0.08, 0.68, s * 0.12);
}
const points = [];
for (let i = 0; i < 1150; i++)
  points.push(
    Math.random() * 32 - 16,
    Math.random() * 32 - 16,
    -Math.random() * 50,
  );
const dust = new T.Points(
  new T.BufferGeometry().setAttribute(
    "position",
    new T.Float32BufferAttribute(points, 3),
  ),
  new T.PointsMaterial({
    size: 0.03,
    color: 0xc8edff,
    transparent: true,
    opacity: 0.55,
  }),
);
scene.add(dust);
let x = 0;
export function draw({
  stage,
  t,
  time,
  lane,
  distance,
  leap,
  impact,
  threat,
  breathing,
  look,
}) {
  const city = stage === 1,
    run = stage === 2;
  room.visible = !city && !run;
  fall.visible = city;
  hall.visible = run;
  scene.fog = city ? blueFog : run ? darkFog : null;
  scene.background = city ? blueFog.color : run ? darkFog.color : black.color;
  gate.visible = (city || run) && distance > 0;
  gate.position.z = -distance;
  hall.position.z = (t * 17) % 10;
  fall.position.z = (t * 28) % 36;
  glow.position.set(0, 1.8, run ? ((t * 17) % 10) - 4 : -4);
  glow.intensity = run ? 50 + 12 * Math.sin(t * 23) : 26;
  dust.position.z = room.visible ? 0 : (t * (city ? 23 : 12)) % 20;
  dust.position.y = Math.sin(time * 0.31);
  x += (lane * 2.6 - x) * 0.32;
  const sway = Math.sin(time * 1.3);
  const shake = impact * 0.09 * Math.sin(time * 98);
  if (room.visible) {
    rain.position.y = 6 - ((time * 5) % 12);
    camera.position.set(
      sway * 0.09 + look.x,
      0.08 * Math.sin(time * 0.87) + look.y,
      stage === 3 ? -Math.min(1, t * 0.1) : 0,
    );
    camera.rotation.set(0, 0, shake);
    bedroom.material.color.setScalar(stage === 3 ? 0.56 + 0.13 * sway : 1);
    dust.material.size = 0.019;
  } else {
    const bob = run ? 0.085 * Math.sin(t * 15) : 0.25 * sway;
    camera.position.set(x, bob + leap + shake, 0);
    camera.rotation.set(
      run ? -0.04 : 0,
      x * 0.035,
      (city ? 0.19 * Math.sin(t * 0.56) : 0.012 * sway) +
        shake +
        (x - lane * 2.6) * 0.045,
    );
    dust.material.size = 0.045;
  }
  camera.zoom = 1 + breathing * 0.05;
  camera.updateProjectionMatrix();
  witness.visible =
    stage === 3 ||
    (run && (t < 1.8 || impact > 0.25)) ||
    (city && t > 6 && t < 8);
  witness.position.set(
    stage === 3 ? 0.28 : city ? -2 : 0,
    -0.2,
    stage === 3
      ? -9 + threat * 7
      : city
        ? -22 + (t - 6) * 12
        : t < 1.8
          ? -15 + t * 9
          : -3 - impact * 3,
  );
  witness.scale.setScalar(stage === 3 ? 2.1 : 1.15);
  witness.rotation.z = 0.055 * sway;
  renderer.render(scene, camera);
}
