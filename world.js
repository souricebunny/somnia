import { creature, tendon } from "./witness.js";
import { film } from "./film.js";
import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

const renderer = new T.WebGLRenderer({
  antialias: true,
  powerPreference: "high-performance",
});
document.querySelector("#stage").prepend(renderer.domElement);
const post = film(renderer);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFShadowMap;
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
  new T.HemisphereLight(0xb8d8f8, 0x846668, 0.25),
);
const glow = new T.PointLight(0xffbda3, 42, 16);
scene.add(glow);
const blueFog = new T.FogExp2(0x2d465d, 0.02);
const darkFog = new T.FogExp2(0x241721, 0.039);
const still = new T.TextureLoader().load("./night.png", resize);
still.colorSpace = T.SRGBColorSpace;
const bedroom = new T.Mesh(
  new T.PlaneGeometry(1, 1),
  new T.MeshBasicMaterial({ map: still }),
);
room.add(bedroom);
bedroom.position.z = -12;
let aspect,
  portrait,
  offset = 0;
function resize() {
  aspect = innerWidth / innerHeight;
  portrait = aspect < 0.8;
  camera.aspect = aspect;
  camera.fov = portrait ? Math.min(102, 68 / aspect) : 72;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(
    Math.min(
      devicePixelRatio,
      Math.sqrt(1650000 / (innerWidth * innerHeight)),
      1.45,
    ),
  );
  renderer.setSize(innerWidth, innerHeight);
  const ratio = still.image ? still.image.width / still.image.height : 16 / 9;
  const height = 24 * Math.tan((camera.fov * Math.PI) / 360);
  const scale = Math.max(aspect / ratio, 1) * 1.045;
  bedroom.scale.set(height * scale * ratio, height * scale, 1);
  offset = -height * (scale * ratio - aspect) * 0.31;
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
  for (const [mat, parts] of surfaces) {
    const mesh = new T.Mesh(mergeGeometries(parts), mat);
    mesh.receiveShadow = true;
    group.add(mesh);
    for (const part of parts) part.dispose();
  }
}
function imageMap(name) {
  const map = new T.TextureLoader().load("./" + name + ".jpg");
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}
const metal = solid(0x2c3134),
  black = solid(0x08090b),
  rust = solid(0x623025);
const red = light(0xff3c23),
  white = light(0xc2f6ff);
const halo = texture((c) => {
  const gradient = c.createRadialGradient(256, 256, 0, 256, 256, 256);
  for (const [pos, color] of [
    [0, "white"],
    [0.09, "#ffffff80"],
    [0.34, "#ffffff25"],
    [1, "#ffffff00"],
  ])
    gradient.addColorStop(pos, color);
  c.fillStyle = gradient;
  c.fillRect(0, 0, 512, 512);
});
function flare(parent, x, y, z, size, color, strength = 1) {
  const sprite = new T.Sprite(
    new T.SpriteMaterial({
      map: halo,
      color,
      transparent: true,
      opacity: strength,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  );
  sprite.position.set(x, y, z);
  sprite.scale.setScalar(size);
  parent.add(sprite);
  return sprite;
}
function wires(group, parts, material) {
  const mesh = new T.Mesh(mergeGeometries(parts), material);
  mesh.castShadow = true;
  group.add(mesh);
  parts.forEach((g) => g.dispose());
  return mesh;
}
const facade = new T.MeshBasicMaterial({
  map: imageMap("facade"),
  color: 0xc6dcfa,
});
const blocks = new T.Group();
const cables = [];
for (let i = 0; i < 8; i++) {
  const angle = (i * Math.PI) / 4;
  const dir = new T.Vector3(Math.cos(angle), Math.sin(angle), 0);
  const radius = 10 + (i % 3) * 3.3;
  for (let j = 0; j < 9; j++) {
    const z = 18 - j * 20;
    const tower = box(
      blocks,
      facade,
      dir.x * (radius + 6),
      dir.y * (radius + 6),
      z,
      12,
      13,
      20,
    );
    tower.rotation.set(0, 0, angle);
    tower.rotateX(Math.PI / 2);
    tower.scale.set(12, 20, 13);
    tower.rotateY(Math.PI / 2);
    for (const dz of [-5, 5]) {
      const ledge = box(
        blocks,
        metal,
        dir.x * radius,
        dir.y * radius,
        z + dz,
        0.7,
        12,
        0.23,
      );
      ledge.rotation.z = angle;
    }
    if (i % 2 === 0 && j % 2 === 0) {
      box(
        blocks,
        red,
        dir.x * (radius - 0.55),
        dir.y * (radius - 0.55),
        z,
        0.24,
        0.24,
        0.24,
      );
      flare(
        fall,
        dir.x * (radius - 0.8),
        dir.y * (radius - 0.8),
        z,
        5,
        0xff2717,
      );
    }
  }
  for (let j = 0; j < 7; j++) {
    const p = dir.clone().multiplyScalar(radius - 1 - j * 0.31);
    cables.push(
      tendon(
        [
          [p.x, p.y, 32],
          [p.x + 0.75, p.y - 1, -13],
          [p.x - 1, p.y, -54],
          [p.x, p.y, -115],
        ],
        [0.022, 0.05, 0.036, 0.024],
        16,
        4,
      ),
    );
  }
}
batch(blocks);
fall.add(blocks);
wires(fall, cables, black);

const awake = imageMap("awake");
const wall = new T.MeshLambertMaterial({ map: imageMap("asylum") });
const scratches = texture((c) => {
  c.fillStyle = "#555";
  c.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 37000; i++) {
    c.fillStyle = Math.random() < 0.5 ? "#0004" : "#fff3";
    c.fillRect(Math.random() * 512, Math.random() * 512, Math.random() * 11, 1);
  }
  for (let i = 0; i < 512; i += 64) {
    c.fillStyle = "#111";
    c.fillRect(i, 0, 2, 512);
    c.fillRect(0, i, 512, 2);
  }
});
const floor = new T.MeshPhongMaterial({
  map: scratches,
  color: 0x729298,
  bumpMap: scratches,
  bumpScale: 0.022,
  specular: 0x8aadb2,
  shininess: 18,
});
const enamel = new T.MeshPhongMaterial({
  color: 0x334542,
  map: scratches,
  bumpMap: scratches,
  bumpScale: 0.016,
  specular: 0x4f5856,
});
const building = new T.Group();
const hoses = [];
const sign = new T.MeshBasicMaterial({
  map: texture((c) => {
    c.fillStyle = "#110504";
    c.fillRect(0, 0, 512, 512);
    c.fillStyle = "#ff321f";
    c.font = "bold 189px Arial";
    c.fillText("EXIT", 42, 320);
  }),
});
for (let i = 0; i < 12; i++) {
  const z = 16 - i * 9;
  box(building, floor, 0, -2.1, z, 9, 0.2, 9);
  box(building, metal, 0, 3.49, z, 9, 0.22, 9);
  box(building, black, 0, 3.13, z, 8.8, 0.19, 0.32);
  box(building, metal, 0, 3, z, 3, 0.19, 0.68);
  for (const side of [-1, 1]) {
    box(
      building,
      i % 3 ? white : red,
      0,
      2.89,
      z + side * 0.18,
      2.74,
      0.044,
      0.082,
    );
    box(building, wall, side * 4.5, 0.7, z, 0.36, 5.4, 9);
    box(building, black, side * 4.25, -1.87, z, 0.14, 0.23, 9);
    box(building, metal, side * 4.14, 0.03, z, 0.18, 4.1, 2.45);
    const door = box(building, enamel, side * 4.01, 0, z, 0.14, 4, 2.22);
    if (i % 3 === 1 && side === 1) {
      door.rotation.y = -0.34;
      door.position.x -= 0.36;
    } else {
      box(building, black, side * 3.925, 0.79, z, 0.06, 1.02, 1.29);
      for (let k = -2; k <= 2; k++)
        box(building, metal, side * 3.88, 0.79, z + k * 0.23, 0.06, 1, 0.035);
      box(building, rust, side * 3.86, -0.22, z + 0.84, 0.22, 0.12, 0.33);
    }
    for (let j = 0; j < 3; j++)
      box(
        building,
        j === 0 ? rust : metal,
        side * (3.21 + j * 0.33),
        2.81,
        z,
        0.21,
        0.19,
        9,
      );
    box(building, black, side * 4.16, -0.41, z + 3, 0.19, 0.15, 3);
    box(building, red, side * 4, 1.36, z + 1.55, 0.16, 0.28, 0.24);
    flare(hall, side * 3.83, 1.35, z + 1.6, 2.9, 0xff230f, 0.88);
    for (let j = 0; j < 3; j++) {
      const x = side * (1.95 + j * 0.23);
      hoses.push(
        tendon(
          [
            [x, 3, z + 4.5],
            [x + 0.3, 2.56, z],
            [x - 0.33, 1.47 + j * 0.28, z - 1.72],
            [x, 3, z - 4.5],
          ],
          [0.034, 0.03, 0.023, 0.026],
          14,
          4,
        ),
      );
    }
  }
  if (i % 3 === 0) box(building, sign, 0, 2.4, z + 0.24, 1.5, 0.7, 0.12);
  flare(hall, 0, 2.73, z, 7, i % 3 ? 0x86eeff : 0xff2713, 0.57);
}
batch(building);
hall.add(building);
wires(hall, hoses, black);
const lamps = Array.from({ length: 4 }, () => {
  const lamp = new T.PointLight(0xb6f6ff, 28, 12);
  scene.add(lamp);
  return lamp;
});
const key = new T.SpotLight(0xe2f5ff, 112, 30, 0.88, 0.74, 1.65);
key.position.set(-1.2, 2.2, 0.8);
key.castShadow = true;
key.shadow.mapSize.set(768, 768);
key.shadow.bias = -0.00025;
key.shadow.normalBias = 0.025;
key.shadow.camera.near = 0.2;
scene.add(key, key.target);
const rim = new T.PointLight(0xff2811, 65, 12);
scene.add(rim);
const motes = [];
for (let i = 0; i < 1000; i++)
  motes.push(
    Math.random() * 19 - 9.5,
    Math.random() * 19 - 9.5,
    -Math.random() * 48,
  );
const dust = new T.Points(
  new T.BufferGeometry().setAttribute(
    "position",
    new T.Float32BufferAttribute(motes, 3),
  ),
  new T.PointsMaterial({
    map: halo,
    size: 0.026,
    color: 0xbfeaff,
    transparent: true,
    opacity: 0.6,
  }),
);
scene.add(dust);
const streaks = [];
for (let i = 0; i < 390; i++) {
  const x = Math.random() * 26 - 13,
    y = Math.random() * 26 - 13,
    z = -Math.random() * 33;
  streaks.push(x, y, z, x + 0.03, y + 0.014, z - 1.8);
}
const rain = new T.LineSegments(
  new T.BufferGeometry().setAttribute(
    "position",
    new T.Float32BufferAttribute(streaks, 3),
  ),
  new T.LineBasicMaterial({
    color: 0xa1c5d4,
    transparent: true,
    opacity: 0.25,
  }),
);
fall.add(rain);

// Barbed root cages and the ward's suspended operating lights.
function snare() {
  const g = new T.Group(),
    roots = [],
    veins = [];
  for (let i = 0; i < 16; i++) {
    const a = i * 2.4,
      x = Math.cos(a),
      z = Math.sin(a);
    const points = [
      [x * 0.5, -2, z * 0.5],
      [x * 0.98, -1, z * 0.8],
      [x * 0.5, 0.22, z * 0.55],
      [x, 1.6, z * 0.7],
      [x * 0.84, 3.3, z * 0.62],
    ];
    roots.push(tendon(points, [0.16, 0.12, 0.19, 0.05, 0.01], 20, 6));
    for (let j = 0; j < 4; j++) {
      const [px, py, pz] = points[j];
      roots.push(
        tendon(
          [
            [px, py, pz],
            [px * 1.12, py + 0.23, pz * 1.1],
            [px * 1.5, py + 0.39, pz * 1.4],
          ],
          [0.087, 0.056, 0.002],
          5,
          5,
        ),
      );
    }
    if (i % 3 === 0)
      veins.push(
        tendon(
          [
            [x, -2, z],
            [x * 0.43, -0.1, z * 0.6],
            [x * 0.91, 1, z * 0.87],
            [x * 0.63, 2.4, z],
          ],
          [0.01, 0.039, 0.027, 0.001],
        ),
      );
  }
  wires(g, roots, black);
  wires(g, veins, red);
  flare(g, 0, 0, 1.06, 5.1, 0xff1004, 1);
  return g;
}
const thorns = snare();
const traps = [-1, 0, 1].map((lane) => {
  const g = thorns.clone();
  g.position.x = lane * 2.6;
  gate.add(g);
  return g;
});
const fence = new T.Group();
gate.add(fence);
const veins = [];
for (let j = 0; j < 14; j++) {
  const y = -1.96 + j * 0.127;
  veins.push(
    tendon(
      [
        [-6, y, 0],
        [-2, y - 0.36 * Math.cos(j * 3.1), Math.sin(j) * 0.34],
        [0, y + 0.23 * Math.sin(j), 0],
        [3, y + 0.26 * Math.cos(j), 0],
        [6, y - 0.3, 0],
      ],
      [0.052, 0.102, 0.059, 0.106, 0.04],
      19,
      5,
    ),
  );
}
for (let i = 0; i < 48; i++) {
  const x = i / 5 - 4.8;
  veins.push(
    tendon(
      [
        [x, -1.84, -0.23],
        [x + 0.12, -0.95, 0.17],
        [x - 0.16, -0.18, -0.06],
        [x + 0.12, 0.15 + 0.24 * Math.cos(i * 5), 0.06],
      ],
      [0.027, 0.066, 0.03, 0.001],
      10,
      4,
    ),
  );
}
wires(fence, veins, black);
for (let i = -4; i <= 4; i++) {
  box(fence, white, i, 0.1, 0, 0.89, 0.036, 0.075);
  flare(fence, i, 0.12, 0.04, 1.98, 0x68eeff, 0.53);
}
const shard = new T.Group();
const gem = new T.Mesh(new T.OctahedronGeometry(0.32), light(0xffefa6));
gem.scale.y = 1.75;
shard.add(gem);
flare(shard, 0, 0, 0.14, 3.65, 0xffad35, 1.35);
gate.add(shard);
const monster = creature();
scene.add(monster.root);
const enemy = monster.root;
const sparks = [];
for (let i = 0; i < 33; i++)
  sparks.push(
    new T.Vector3(
      Math.random() - 0.5,
      Math.random() - 0.5,
      Math.random() - 0.5,
    ),
  );
const spray = new T.Points(
  new T.BufferGeometry().setFromPoints(sparks),
  new T.PointsMaterial({ color: 0xffcf79, size: 0.055, transparent: true }),
);
scene.add(spray);
let attackLane = 0,
  hunting = false;
export function obstacle(blocked, jump, relic, hunt) {
  hunting = hunt;
  attackLane = blocked[0] ?? 0;
  traps.forEach(
    (trap, i) =>
      (trap.visible =
        blocked.includes(i - 1) && (!hunt || i - 1 !== attackLane)),
  );
  fence.visible = jump;
  shard.visible = relic != null;
  shard.position.x = (relic ?? 0) * 2.6;
}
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
  dt,
  scare,
  burst,
  pulse,
  blink,
  cover,
}) {
  const city = stage === 1,
    run = stage === 2,
    bed = stage === 3;
  const wave = Math.sin(time * 1.3);
  const attack = scare > 0;
  room.visible = !city && !run;
  fall.visible = city;
  hall.visible = run;
  scene.fog = city ? blueFog : run ? darkFog : null;
  scene.background = city ? blueFog.color : run ? darkFog.color : black.color;
  gate.visible = (city || run) && distance > 0;
  gate.position.z = -distance;
  shard.rotation.y = t * 4;
  shard.position.y = 0.24 * Math.sin(t * 4);
  for (const trap of traps)
    trap.rotation.y = 0.17 * Math.sin(t * 5 + trap.position.x);
  const hallwayTime = run ? t - Math.min(3.15, Math.max(0, t - 11.14)) : 0;
  hall.position.z = (hallwayTime * 16) % 27;
  fall.position.z = (t * 21) % 40;
  rain.position.z = (t * 21) % 8;
  dust.position.z = room.visible ? 0 : (t * (city ? 21 : 16)) % 16;
  dust.position.y = Math.sin(time * 0.31);
  dust.material.size = room.visible ? 0.036 : 0.082;
  const panic = T.MathUtils.clamp((pulse - 90) / 85, 0, 1);
  const shake = impact * 0.063 * Math.sin(time * 98);
  const rush = attack ? Math.sin(scare * Math.PI) : 0;
  bedroom.material.map = bed ? awake : still;
  bedroom.position.x = bed ? 0 : offset;
  if (room.visible) {
    camera.position.set(
      wave * 0.09 + look.x,
      0.055 * Math.sin(time * 0.87) + look.y,
      bed ? -0.18 : 0,
    );
    camera.rotation.set(0, 0, shake);
    bedroom.material.color.setScalar(
      bed ? 0.46 + wave * 0.11 : 1 + 0.07 * wave,
    );
  } else {
    const bob = run && !cover ? 0.095 * Math.sin(t * 16) : 0.18 * wave;
    camera.position.set(x, bob + leap + shake, 0);
    camera.rotation.set(
      run ? -0.055 : 0,
      x * 0.051,
      (city ? 0.21 * Math.sin(t * 0.56) : 0.019 * Math.sin(8 * t)) +
        shake +
        (x - lane * 2.6) * 0.071,
    );
  }
  camera.zoom = 1 + breathing * 0.06 + rush * 0.16;
  camera.updateProjectionMatrix();
  const redPhase = run && (t > 19 || Math.sin(t * 1.17) > 0.83);
  lamps.forEach((lamp, i) => {
    lamp.visible = run;
    lamp.position.set(
      0,
      2.62,
      7 + hall.position.z - 9 * (i + Math.floor(hall.position.z / 9)),
    );
    const emergency =
      redPhase || (1 + i + Math.floor(hall.position.z / 9)) % 3 === 0;
    lamp.color.setHex(emergency ? 0xff2410 : 0x95e8ff);
    lamp.intensity = cover
      ? 1
      : (emergency ? 33 : 20) * (1 + 0.07 * Math.sin(45 * t + i));
  });
  glow.position.set(attack ? x : attackLane * 2.6, 0, 1 - distance);
  glow.color.setHex(0xff190c);
  glow.intensity = gate.visible && !fence.visible ? (hunting ? 7 : 42) : 0;
  const stalk = gate.visible && hunting;
  enemy.visible = attack || cover || (bed && t > 1.53) || stalk;
  if (attack) {
    const offset = 1 - scare;
    enemy.position.set(
      camera.position.x + (city ? 0.17 : -0.16) * Math.sin(8 * offset),
      camera.position.y - 1.05,
      -1.29 -
        0.28 * Math.sin(13 * offset) -
        offset ** 5 * 4.5 +
        camera.position.z,
    );
    enemy.rotation.set(0, -camera.rotation.y, Math.sin(7 * offset) * 0.12);
    if (city) {
      enemy.rotation.z = Math.PI * (1 - 0.28 * offset);
      enemy.position.y = camera.position.y + 1.12;
    } else if (run) {
      enemy.position.x += Math.cos(7 * offset) * 0.31;
      enemy.rotation.z = 0.42 * Math.cos(7 * offset);
    }
  } else if (cover) {
    enemy.position.set(
      x + 1.25 * Math.sin((t - 11) * 3),
      -0.1,
      -11 + (t - 11.14) * 3,
    );
    enemy.rotation.set(0, -0.18, 0.12);
  } else if (bed) {
    enemy.position.set(0.25 + 0.19 * wave, -0.72, -5.1 + threat * 3.35);
    enemy.rotation.set(0, -0.08, 0);
  } else {
    enemy.position.set(attackLane * 2.6, run ? 0.29 : -0.23, -distance);
    enemy.rotation.set(
      0,
      (x - attackLane * 2.6) * 0.077,
      city ? 0.33 * wave : 0,
    );
  }
  monster.haunt(
    time,
    attack ? 1 : bed ? threat : Math.max(0.2, 1 - distance / 18),
    run && !attack ? 0.58 : 0,
  );
  rim.visible = enemy.visible;
  rim.position.copy(enemy.position);
  rim.position.z -= 1.34;
  rim.position.y += 1.22;
  rim.color.setHex(bed ? 0x7bbfff : 0xff2010);
  rim.intensity = attack ? 22 : 68;
  key.visible = run || enemy.visible || gate.visible;
  key.position.set(x - 1.5, attack ? 1.02 : 2.3, 0.75);
  key.target.position.set(x, 0, -8);
  key.intensity = run ? 57 : 42;
  if (enemy.visible) {
    key.target.position.copy(enemy.position);
    key.target.position.y += attack && city ? -1 : 1;
    key.intensity = attack ? 9 : bed ? 24 : 78;
  }
  spray.visible = burst > 0;
  spray.position.set(x, 0, -2);
  spray.material.opacity = burst;
  spray.scale.setScalar((1 - burst) * 6);
  if (stage === 0) renderer.render(scene, camera);
  else
    post(
      scene,
      camera,
      time,
      Math.min(1, rush + impact + panic * 0.33 + (city ? 0.29 : 0)),
      impact + panic,
      blink,
    );
}
