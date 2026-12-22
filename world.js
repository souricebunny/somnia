import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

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

const darkFog = new T.FogExp2(0x111c25, 0.034);
const still = new T.TextureLoader().load("./threshold.jpg", resize);
still.colorSpace = T.SRGBColorSpace;
const bedroom = new T.Mesh(
  new T.PlaneGeometry(1, 1),
  new T.MeshBasicMaterial({ map: still }),
);
room.add(bedroom);
bedroom.position.z = -12;
let aspect,portrait;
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

const follow = new T.PointLight(0xffe9cc, 18, 9);
scene.add(follow);
const sky = imageMap("sky");
const skyFog = new T.FogExp2(0x678db5, 0.007);
const clouds = new T.Group();
scene.add(clouds);
const mist = texture((c) => {
  for (let i = 0; i < 200; i++) {
    const x = 256 + (Math.random() + Math.random() - 1) * 180,
      y = 256 + (Math.random() + Math.random() - 1) * 145;
    const r = 18 + Math.random() * 55;
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, "#ffffff32");
    g.addColorStop(1, "#ffffff00");
    c.fillStyle = g;
    c.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
});
const cloudMat = new T.SpriteMaterial({
  map: mist,
  transparent: true,
  opacity: 0.12,
  depthWrite: false,
  fog: false,
});
for (let i = 0; i < 13; i++) {
  const cloud = new T.Sprite(cloudMat);
  const a = i * 2.4;
  cloud.position.set(15 * Math.cos(a), 12 * Math.sin(a), 0);
  cloud.scale.set(16 + (i % 5), 11 + (i % 7), 1);
  clouds.add(cloud);
}
const stonework = solid(0x292331);
const shaft = new T.Group();
for (let i = 0; i < 12; i++) {
  const ring = new T.TorusGeometry(9.8, 0.28, 6, 32);
  ring.translate(0, 0, -3 * i);
  const mesh = new T.Mesh(ring, i % 4 === 0 ? red : stonework);
  shaft.add(mesh);
}
const tube = new T.Mesh(
  new T.CylinderGeometry(10, 10, 36, 32, 1, true),
  new T.MeshBasicMaterial({ color: 0x100f17, side: T.BackSide }),
);
tube.rotation.x = Math.PI / 2;
tube.position.z = -17;
shaft.add(tube);
fall.add(shaft);
const awake = imageMap("awake");
const wakingRoom=new T.MeshBasicMaterial({map:awake});
const threshold=bedroom.material;
const doorTime={value:0};
// Disturb the flooded reflection only below the elevator sill.
threshold.onBeforeCompile=shader=>{
 shader.uniforms.doorTime=doorTime;
 shader.fragmentShader="uniform float doorTime;\n"+shader.fragmentShader.replace("#include <map_fragment>",`
  vec2 door=vMapUv;
  float depth=1.-smoothstep(.0,.32,door.y);
  float ripples=sin(door.y*244.+doorTime*1.82+sin(door.x*40.))+.43*sin(door.y*733.-doorTime*2.26);
  door.x+=.0048*depth*ripples;
  vec4 roomTex=texture2D(map,door);
  float pulse=sin(doorTime*1.9)+.3*sin(doorTime*8.);
  roomTex.r*=1.+.19*pulse*smoothstep(.05,.32,roomTex.r-roomTex.b);
  diffuseColor*=roomTex;
 `);
};

const brass = new T.MeshPhongMaterial({
  color: 0xb38b54,
  specular: 0xffe6a4,
  shininess: 27,
  emissive: 0x231507,
});
const lacquer = solid(0x34212a);
const marble=imageMap("stone")
const plaster=imageMap("wall")
const stone=new T.MeshPhongMaterial({map:marble,specular:0x696d77,shininess:29,bumpMap:marble,bumpScale:.044})
const bulb=light(0xffe7b5)
const nightGlass=light(0x405675)
const onyx=solid(0x13191e)
const runnerMap=imageMap("floor")
const carpet=new T.MeshPhongMaterial({map:runnerMap,bumpMap:runnerMap,bumpScale:.021,shininess:6,specular:0x110c12})
const roomDoor=new T.MeshLambertMaterial({map:plaster})
const passage=new T.Group()
scene.add(passage)
const corridorWalls=[]
const fluorescent=light(0xc0eddc)
for(const s of [-1,1]){
 const wall=new T.Group()
 const rail=new T.Group()
 for(let i=0;i<19;i++){
    const z=36-i*6
    box(wall,roomDoor,0,1,z,.32,6,6)
    box(wall,onyx,-s*.17,-1.85,z,.17,.3,6)
    box(wall,black,-s*.15,1,z-2.99,.16,6,.052)
    box(wall,brass,-s*.22,.31,z+2.05,.14,.25,.36)
    box(wall,red,-s*.30,.31,z+2.05,.02,.035,.14)
    for(const h of [3.4,3.67])box(wall,metal,-s*.26,h,z,.18,.154,6)
    if(i%2===0){
      box(rail,onyx,s*2.15,4.12,z,4.35,.3,12)
      box(rail,black,s*2.17,3.89,z,4.34,.21,.27)
      box(rail,fluorescent,s*.72,3.74,z,1.41,.04,.14)
    }
 }
 batch(wall);batch(rail)
 passage.add(wall,rail)
 corridorWalls.push({s,wall,rail})
}
const architecture = new T.Group();
const trimParts = [];
const chain = [];
const sign = new T.MeshBasicMaterial({
  map: texture((c) => {
    c.fillStyle = "#160f0e";
    c.fillRect(0, 0, 512, 512);
    c.fillStyle = "#ffde98";
    c.font = "80px Georgia";
    c.textAlign = "center";
    c.fillText("HOTEL", 256, 143);
    c.font = "206px Georgia";
    c.fillText("213", 256, 374);
    c.fillRect(90, 428, 332, 4);
  }),
});
// The foyer wraps by two bays. Ground panels move independently when the pit opens.
const deck = new T.Group();
scene.add(deck);
const floorTiles = [];
for (let i = 0; i < 12; i++) {
  const z = 36 - i * 12;
  for (let k = -2; k <= 2; k++) {
    const tile = new T.Group();
    const width = k === 0 ? 8 : k === 1 || k === -1 ? 6 : 10;
    const x = k === 0 ? 0 : Math.sign(k) * (Math.abs(k) === 1 ? 7 : 15);
    const slab = box(tile, stone, 0, -0.24, 0, width, 0.48, 12);
    slab.receiveShadow = true;
    if (k === 0) {
      const runner = box(tile, carpet, 0, 0.005, 0, 7.92, 0.015, 12);
      runner.receiveShadow = true;
    }
    tile.position.set(x, -2, z);
    deck.add(tile);
    floorTiles.push({ tile, x, z });
  }
  box(architecture, onyx, 0, 19, z, 40, 0.7, 12);
  for (const side of [-1, 1]) {
    const X = side * 9.2;
    box(architecture, lacquer, side * 19, 8, z, 1, 22, 12);
    box(architecture, nightGlass, side * 18.4, 9, z, 0.3, 14, 8);
    for (let j = -3; j <= 3; j++)
      box(architecture, black, side * 18.1, 9, z + j, 0.3, 14, 0.085);
    for (const y of [4.8, 11.5, 17.5]) {
      box(architecture, onyx, side * 14.3, y, z, 9, 0.67, 12);
      box(architecture, brass, side * 9.78, y + 0.21, z, 0.16, 0.17, 12);
      box(architecture, brass, side * 9.78, y + 1.27, z, 0.09, 0.1, 12);
      for (let k = 0; k < 16; k++)
        box(
          architecture,
          metal,
          side * 9.8,
          y + 0.72,
          z - 6 + k * 0.75,
          0.09,
          1.12,
          0.08,
        );
    }
    const column = new T.CylinderGeometry(0.79, 1.08, 21, 16);
    column.translate(X, 8.4, z);
    trimParts.push(column);
    for (const y of [-1.2, -0.87, 3.9, 4.4, 10.8, 11.2, 17.6, 18]) {
      box(architecture, brass, X, y, z, 2.16, 0.17, 2.16);
    }
    box(architecture, onyx, X, -1.69, z, 2.55, 0.64, 2.55);
    for (const y of [1.2, 7.6, 14.3]) {
      box(architecture, brass, X - side * 1.05, y, z, 0.32, 2, 0.5);
      box(architecture, bulb, X - side * 1.24, y, z, 0.18, 1.48, 0.28);
      if (i < 8 && y < 10)
        flare(hall, X - side * 1.4, y, z, 5.7, 0xc2d7ff, 0.48);
    }
    // Recessed brass elevator doors.
    box(architecture, black, side * 14, 0.4, z - 4, 0.54, 5, 5.6);
    for (const off of [-1.17, 1.17])
      box(
        architecture,
        brass,
        side * 13.68,
        0.17,
        z - 4 + off,
        0.18,
        4.36,
        2.27,
      );
    box(architecture, bulb, side * 13.51, 2.6, z - 4, 0.15, 0.12, 0.38);
    if (i % 6 === 2) {
      box(architecture, sign, side * 6.95, 1.86, z, 1.76, 2.14, 0.28);
      box(architecture, brass, side * 7.8, 3.04, z, 3.55, 0.09, 0.19);
    }
  }
  if (i % 2 === 0) {
    box(architecture, brass, 0, 13, z, 0.1, 12, 0.1);
    for (let j = 0; j < 3; j++) {
      const r = 1 + j * 0.9,
        y = 5.85 + j * 0.85;
      const hoop = new T.TorusGeometry(r, 0.075, 6, 36);
      hoop.rotateX(Math.PI / 2);
      hoop.translate(0, y, z);
      chain.push(hoop);
      for (let k = 0; k < 24; k++) {
        const a = (k * Math.PI) / 12;
        box(
          architecture,
          bulb,
          Math.cos(a) * r,
          y - 0.26,
          z + Math.sin(a) * r,
          0.085,
          0.34 + 0.27 * (k % 2),
          0.085,
        );
      }
    }
    flare(hall, 0, 6.1, z, 13, 0xffdaaa, 0.51);
  }
}
batch(architecture);
hall.add(architecture);
wires(hall, trimParts, stone);
wires(hall, chain, brass);
const smooth = (value, a, b) => T.MathUtils.smoothstep(value, a, b);
function lobby(t, run) {
  deck.visible = run;
  passage.visible=false;
  if (!run) return;
  // The shaft opens directly beneath the runner while the last panels shear away.
  const squeeze=smooth(t,6,10)*(1-smooth(t,25.7,27.46))
  passage.visible=squeeze>0
  for(const {s,wall,rail} of corridorWalls){
    wall.position.x=s*(18.6-14.12*squeeze)
    rail.position.y=(1-squeeze)*15
  }
  const travel =
    t < 0
      ? Math.max(-6, t) * 1.15
      : (Math.min(t, 27.55) - Math.min(3.15, Math.max(0, t - 11.14))) * 18;
  deck.position.z = hall.position.z = ((travel % 24) + 24) % 24;
  passage.position.z=hall.position.z
  for (const { tile, x, z } of floorTiles) {
    const depth = z + deck.position.z;
    const distance = Math.hypot(x, depth + 4);
    const collapse =
      distance < 15
        ? smooth(t, 27.35 + distance * 0.024, 28.72 + distance * 0.025)
        : 0;
    tile.position.set(
      x + (x || depth > 0 ? Math.sign(x || 1) : -1) * collapse * 13,
      -2 - collapse * (5 + distance * 0.55),
      z,
    );
    tile.rotation.set(
      collapse * (depth * 0.18 + 0.85),
      0,
      collapse * (x * 0.16 - 0.74),
    );
  }
}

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

const burgundy = new T.MeshPhongMaterial({
  color: 0x842328,
  specular: 0x5d281b,
});
const blueCase = new T.MeshPhongMaterial({
  color: 0x324856,
  specular: 0x36525b,
});
const tag = light(0xe8d19b);
function luggage(parent, x, y, z, w, h, material) {
  const suitcase = new T.Group();
  const body = new T.Mesh(
    new RoundedBoxGeometry(w, h, 0.68, 3, 0.095),
    material,
  );
  body.castShadow = true;

  for (const side of [-1, 1]) {
    box(suitcase, onyx, side * w * 0.31, 0, 0, 0.075, h + 0.012, 0.705);
    box(suitcase, brass, side * w * 0.31, h * 0.19, 0.369, 0.108, 0.105, 0.03);
    box(
      suitcase,
      black,
      side * w * 0.36,
      -h / 2 - 0.037,
      0,
      0.095,
      0.103,
      0.15,
    );
    box(suitcase, brass, side * 0.16, h / 2 + 0.06, 0, 0.035, 0.13, 0.07);
  }
  box(suitcase, black, 0, h / 2 + 0.127, 0, 0.37, 0.058, 0.095);
  box(suitcase, tag, 0.14, h / 2 - 0.09, 0.36, 0.1, 0.216, 0.018).rotation.z =
    0.38;
  for (let j = -2; j <= 2; j++)
    box(suitcase, material, j * w * 0.096, 0, 0.339, 0.028, h * 0.74, 0.025);
  batch(suitcase);
  suitcase.add(body);
  suitcase.position.set(x, y, z);
  parent.add(suitcase);
  return suitcase;
}
function cart() {
  const g = new T.Group(),
    base = new T.Group();
  box(base, burgundy, 0, -1.64, 0, 2.06, 0.19, 1.22);
  box(base, brass, 0, -1.73, 0, 2.13, 0.072, 1.26);
  const rails = [];
  for (const s of [-1, 1]) {
    for (const end of [-1, 1]) {
      const wheel = new T.Mesh(
        new T.CylinderGeometry(0.126, 0.126, 0.1, 12),
        black,
      );
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(s * 0.84, -1.86, end * 0.44);
      g.add(wheel);
    }
    rails.push(
      tendon(
        [
          [-0.95, -1.66, s * 0.46],
          [-0.95, 0.22, s * 0.46],
          [-0.87, 0.85, s * 0.46],
          [-0.45, 1.17, s * 0.46],
          [0, 1.22, s * 0.46],
          [0.45, 1.17, s * 0.46],
          [0.87, 0.85, s * 0.46],
          [0.95, 0.22, s * 0.46],
          [0.95, -1.66, s * 0.46],
        ],
        [0.06, 0.06],
        42,
        8,
      ),
    );
    box(base, brass, s * 0.94, -0.01, 0, 0.06, 0.06, 0.96);
  }
  box(base, brass, 0, 1.22, 0, 0.08, 0.08, 1.06);
  box(base, brass, 0, 1.32, 0, 0.07, 0.29, 0.07);
  const finial = new T.Mesh(new T.SphereGeometry(0.116, 12, 8), brass);
  finial.position.y = 1.48;
  g.add(finial);
  wires(g, rails, brass);
  batch(base);
  g.add(base);
  luggage(g, -0.41, -0.76, 0, 0.88, 1.42, burgundy);
  luggage(g, 0.46, -0.88, 0.04, 0.74, 1.18, blueCase);
  luggage(g, 0.05, 0.32, 0, 1.47, 0.48, lacquer).rotation.z = -0.14;
  flare(g, 0, -1.43, 0.68, 3.2, 0xff3419, 0.85);
  return g;
}
const trolley = cart();
const traps = [-1, 0, 1].map((lane) => {
  const g = trolley.clone();
  g.position.x = lane * 2.6;
  gate.add(g);
  return g;
});
const lost = new T.Group();
scene.add(lost);
for (let i = 0; i < 8; i++) {
  const s = luggage(lost, 0, 0, 0, 1.43, 1.93, i % 2 ? blueCase : burgundy);
  s.scale.setScalar(1.32);
}
const fence = new T.Group();
gate.add(fence);
const ropes = [];
const aqua = light(0x89fcff);
for (const x of [-4.12, -1.34, 1.34, 4.12]) {
  const post = new T.Mesh(
    new T.CylinderGeometry(0.052, 0.068, 1.44, 12),
    brass,
  );
  post.position.set(x, -1.26, 0);
  const foot = new T.Mesh(new T.CylinderGeometry(0.13, 0.29, 0.073, 12), brass);
  foot.position.set(x, -1.924, 0);
  const top = new T.Mesh(new T.SphereGeometry(0.122, 14, 10), aqua);
  top.position.set(x, -0.49, 0);
  fence.add(post, foot, top);
  flare(fence, x, -0.49, 0.1, 1.46, 0x6efcff);
}
for (const x of [-2.73, 0, 2.73]) {
  ropes.push(
    tendon(
      [
        [x - 1.36, -0.57, 0],
        [x, -0.94, 0],
        [x + 1.36, -0.57, 0],
      ],
      [0.079, 0.079],
    ),
  );
}
wires(fence, ropes, aqua);
const shard = new T.Group();
const gold = light(0xffce56);
const bow = new T.Mesh(new T.TorusGeometry(0.242, 0.073, 8, 28), gold);
bow.position.y = 0.31;
shard.add(bow);
box(shard, gold, 0, -0.209, 0, 0.115, 0.641, 0.12);
box(shard, gold, 0.095, -0.33, 0, 0.19, 0.1, 0.12);
box(shard, gold, 0.095, -0.485, 0, 0.19, 0.1, 0.12);
shard.rotation.z = -0.61;
gate.add(shard);
flare(shard, 0, 0, 0.04, 2.68, 0xff9d21, 0.73);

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
  const freefall = stage === 1,
    run = stage === 2,
    bed = stage === 3;
  x += (lane * 2.6 - x) * (1 - Math.exp(-dt * 31));
  const wave = Math.sin(time * 1.3);
  const attack = scare > 0;
  room.visible = !freefall && !run;
  const pit = run && t > 27.3;
  const pitch = pit ? smooth(t, 27.52, 29.22) : 0;
  const drop = pit ? Math.max(0, t - 28.05) : 0;
  const opening = run && t < 0;
  const turn = opening ? smooth(t, -1.14, 0) : 1;
  fall.visible = freefall || pit;
  fall.rotation.x = pit ? -Math.PI / 2 : 0;
  fall.position.y = pit ? -2 : 0;
  hall.rotation.y = 0;
  lobby(t, run);
  hall.visible = run;
  scene.fog = freefall ? skyFog : run ? darkFog : null;
  scene.background =
    freefall || drop > 1.45 ? sky : run ? darkFog.color : black.color;
  if (freefall && sky.image) {
    const ratio = sky.image.width / sky.image.height;
    sky.repeat.set(Math.min(1, aspect / ratio), Math.min(1, ratio / aspect));
    sky.repeat.multiplyScalar(0.91 + 0.05 * Math.cos(0.45 * t));
    sky.offset.set((1 - sky.repeat.x) / 2, (1 - sky.repeat.y) / 2);
    scene.backgroundIntensity = 0.74 - 0.23 * smooth(t, 15, 23);
  }
  clouds.visible = freefall;
  if (freefall)
    clouds.children.forEach(
      (cloud, i) => (cloud.position.z = ((t * 39 + i * 7.1) % 92) - 90),
    );
  gate.visible = (freefall || run) && distance > 0;
  const back = 0.75;
  gate.position.z = -distance - back;
  gate.position.y = freefall ? 0.1 : 0;
  lost.visible = freefall;
  if (freefall)
    lost.children.forEach((bag, i) => {
      const z = ((t * 30 + i * 12) % 75) - 72;
      const side = i % 2 ? 1 : -1;
      bag.position.set(side * (7 + (i % 3) * 2), Math.sin(i * 25) * 7, z);
      bag.rotation.set(t * 1.6 + i, t * 0.91, i + t * 0.77);
    });
  shard.rotation.y = Math.sin(t * 4) * 0.8;
  shard.position.y = 0.24 * Math.sin(t * 4);
  for (const trap of traps) {
    trap.rotation.set(
      freefall ? t * 1.24 : 0,
      0.17 * Math.sin(t * 5 + trap.position.x),
      freefall ? 0.39 * Math.sin(t * 2) : 0,
    );
  }
  fall.position.z = freefall ? 28 + t * 22 : 0;
  shaft.visible = pit || (freefall && t < 0.45);
  rain.position.z = freefall ? (t * 32) % 8 : 0;
  dust.visible = !freefall;
  dust.position.z = room.visible
    ? 0
    : Math.max(0, t * (freefall ? 21 : 16)) % 16;
  dust.position.y = Math.sin(time * 0.31);
  dust.material.size = room.visible ? 0.036 : 0.082;
  const panic = T.MathUtils.clamp((pulse - 90) / 85, 0, 1);
  const shake = impact * 0.063 * Math.sin(time * 98);
  const rush = attack ? Math.sin(scare * Math.PI) : 0;
  const sprint=(run&&!opening&&!cover&&!pit)||freefall
  const sidestep=(lane*2.6-x)/2.6
  const nightVision=run?smooth(t,8.65,9.55)*(1-smooth(t,15.6,16.25)):0
  const fever=run?smooth(t,15,22):freefall?smooth(t,6,22):0
  const speedBlur=sprint?(.25+panic*.22+fever*.31):0
  const foot=t*13.5

  bedroom.material = bed ? wakingRoom : threshold;
  doorTime.value=time;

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
    const bob = run&&!cover?.059*Math.sin(foot)+.016*Math.sin(foot*2):.062*wave
    const lean=freefall?.077*Math.sin(t*.63):.012*Math.sin(foot*.5)
    camera.position.set(x+.034*Math.cos(foot*.5),bob+leap*.77+shake,0)
    camera.rotation.set((run?-.078:0)-leap*.058+.012*Math.sin(foot),-.026*sidestep,lean+shake+.109*sidestep,"YXZ")
  }
  follow.visible=run||freefall
  follow.position.set(x+.4,.6,-2.3)
  follow.intensity=cover?2:freefall?21:6
  if (opening) {
    camera.position.set(0, 0.2 + 0.05 * wave, 0);
    camera.rotation.set(
      0.22 * (1 - smooth(t, -6, -2)),
      Math.PI * (1 - turn),
      -0.08 * Math.sin(Math.PI * turn),
      "YXZ",
    );
  } else if (pit) {
    camera.position.set(0, 1.24 * (1 - pitch) - 4 * drop * drop, 0);
    camera.rotation.set(
      -0.105 * (1 - pitch) - (Math.PI / 2) * pitch,
      0,
      0.085 * Math.sin(pitch * Math.PI * 2),
      "YXZ",
    );
  }

  camera.zoom = 1 + breathing*.06 + rush*.18 - speedBlur*.23 - Math.abs(sidestep)*.042;
  camera.updateProjectionMatrix();
  const redPhase = run && t > 20;
  lamps.forEach((lamp, i) => {
    lamp.visible = run;
    const side = i % 2 ? 1 : -1;
    const z = (hall.position.z % 12) - 12 * Math.floor(i / 2);
    lamp.position.set(side * (passage.visible?2.42:6.5), 1.8, z);
    lamp.color.setHex(redPhase ? 0xff3823 : i%3===0?0xa5c0ff:0xffd2a1);
    lamp.intensity = cover
      ? 1
      : (passage.visible?18:72) * (1 + 0.045 * Math.sin(30 * t + i));
  });
  glow.position.set(attack ? x : attackLane * 2.6, 0, 1 - distance - back);
  glow.color.setHex(0xff4c28);
  glow.intensity = gate.visible && !fence.visible ? (hunting ? 7 : 42) : 0;
  const stalk = gate.visible && hunting;
  enemy.visible = opening || attack || cover || (bed && t > 1.53) || stalk;
  if (attack) {
    const offset = 1 - scare;
    enemy.position.set(
      camera.position.x + (freefall ? 0.17 : -0.16) * Math.sin(8 * offset),
      camera.position.y - 1.05,
      -1.29 -
        0.28 * Math.sin(13 * offset) -
        offset ** 5 * 4.5 +
        camera.position.z,
    );
    enemy.rotation.set(0, -camera.rotation.y, Math.sin(7 * offset) * 0.12);
    if (freefall) {
      enemy.rotation.z = Math.PI * (1 - 0.28 * offset);
      enemy.position.y = camera.position.y + 1.12;
    } else if (run) {
      enemy.position.x += Math.cos(7 * offset) * 0.31;
      enemy.rotation.z = 0.42 * Math.cos(7 * offset);
    }
  } else if (opening) {
    enemy.position.set(0, 0, 19 - 15 * smooth(t, -3, -1));
    enemy.rotation.set(0, Math.PI, 0);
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
    enemy.position.set(attackLane * 2.6, run ? 0.29 : -0.23, -distance - back);
    enemy.rotation.set(
      0,
      (x - attackLane * 2.6) * 0.077,
      freefall ? 0.33 * wave : 0,
    );
  }
  monster.haunt(
    time,
    attack ? 1 : bed ? threat : Math.max(0.2, 1 - distance / 18),
    run && !attack ? 0.58 : 0,
  );
  rim.visible = enemy.visible;
  rim.position.copy(enemy.position);
  rim.position.z += opening ? 1.34 : -1.34;
  rim.position.y += 1.22;
  rim.color.setHex(bed ? 0x7bbfff : 0xff2010);
  rim.intensity = attack ? 22 : 68;
  key.visible = run || enemy.visible || gate.visible;
  key.position.set(x-.38,attack?1.02:.62,.24);
  key.angle=attack?.88:.55
  key.penumbra=.8

  key.target.position.set(x+.8*Math.sin(t*3),-.52+.36*Math.sin(t*5),-9);
  if (pit) key.target.position.set(0, -8, -2);
  key.intensity = run ? 172 : 47;
  if (enemy.visible) {
    key.target.position.copy(enemy.position);
    key.target.position.y += attack && freefall ? -1 : 1;
    key.intensity = attack ? 9 : bed ? 24 : 78;
  }
  spray.visible = burst > 0;
  spray.position.set(x, 0, -2.7);
  spray.material.opacity = burst;
  spray.scale.setScalar((1 - burst) * 6);
  if (stage === 0) renderer.render(scene, camera);
  else
    post(
      scene,
      camera,
      time,
      Math.min(1, rush + impact + speedBlur),
      impact + panic,
      blink,nightVision,fever,
    );
}
