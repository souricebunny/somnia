import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

const V = (x, y, z) => new T.Vector3(x, y, z);
const hide = new T.MeshStandardMaterial({ color: 0x282125, roughness: 0.48 });
const bone = new T.MeshStandardMaterial({ color: 0x6b5242, roughness: 0.61 });
const tar = new T.MeshStandardMaterial({ color: 0x110d14, roughness: 0.31 });

const maskMap = new T.TextureLoader().load("./mask.jpg");
maskMap.colorSpace = T.SRGBColorSpace;
const mask = new T.MeshStandardMaterial({
  map: maskMap,
  emissiveMap: maskMap,
  emissive: 0x665858,
  roughness: 0.55,
});

// Circular sections follow a curved spine, tapering independently at joints and claws.
export function tendon(nodes, radii, segments = 12, sides = 7) {
  const path = new T.CatmullRomCurve3(nodes.map((p) => V(...p)));
  const frames = path.computeFrenetFrames(segments, false);
  const vertices = [],
    indices = [];
  for (let i = 0; i <= segments; i++) {
    const center = path.getPointAt(i / segments);
    const u = (i / segments) * (radii.length - 1);
    const k = Math.min(Math.floor(u), radii.length - 2);
    const radius = T.MathUtils.lerp(radii[k], radii[k + 1], u - k);
    for (let j = 0; j < sides; j++) {
      const angle = (2 * Math.PI * j) / sides;
      const p = center
        .clone()
        .addScaledVector(frames.normals[i], radius * Math.cos(angle))
        .addScaledVector(frames.binormals[i], radius * Math.sin(angle));
      vertices.push(p.x, p.y, p.z);
      if (i) {
        const a = i * sides + j,
          b = i * sides + ((j + 1) % sides);
        indices.push(a - sides, b - sides, a, b - sides, b, a);
      }
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}
function build(parent, mat, geos) {
  const mesh = new T.Mesh(mergeGeometries(geos), mat);
  mesh.castShadow = true;
  parent.add(mesh);
  for (const g of geos) g.dispose();
  return mesh;
}
function joint(parent, x, y, z) {
  const g = new T.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}
function sculpt() {
  const geo = new T.SphereGeometry(1, 68, 64);
  const { position, uv } = geo.attributes;
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i),
      y = position.getY(i),
      z = position.getZ(i);
    const socket = Math.exp(
      -(((Math.abs(x) - 0.42) ** 2 + 0.9 * (y - 0.43) ** 2) * 36),
    );
    const mouth = Math.exp(-(x * x * 14 + (y + 0.45) ** 2 * 9));
    const jaw = 1 - 0.27 * Math.max(0, -y);
    position.setXYZ(
      i,
      0.34 * x * jaw,
      0.49 * y,
      0.35 * z - Math.max(z, 0) * (0.085 * socket + 0.15 * mouth),
    );
    uv.setXY(i, 0.5 + 0.5 * x, 0.5 + 0.5 * y);
  }
  geo.computeVertexNormals();
  return geo;
}
export function creature() {
  const root = new T.Group();
  const torso = joint(root, 0, 0, 0);
  const skull = joint(torso, 0, 1.11, 0.38);
  const face = new T.Mesh(sculpt(), mask);
  face.castShadow = true;
  skull.add(face);
  const bones = [],
    skin = [],
    crown = [],
    hair = [];
  skin.push(
    tendon(
      [
        [0, -0.55, 0],
        [0, -0.27, 0],
        [0, 0.12, 0.02],
        [0, 0.53, 0.03],
        [0, 0.66, 0.12],
        [0, 0.98, 0.33],
      ],
      [0.01, 0.28, 0.19, 0.39, 0.24, 0.13],
      30,
      20,
    ),
  );
  const arms = [],
    legs = [],
    shreds = [];
  for (let i = 0; i < 52; i++) {
    const a = i * 2.4,
      r = 0.31 + 0.17 * Math.sin(i * 0.85) ** 2;
    const x = r * Math.cos(a),
      z = r * Math.sin(a);
    const tail = 0.88 + 0.95 * Math.sin(i * 7.46) ** 2;
    shreds.push(
      tendon(
        [
          [x * 0.53, 0.04, z * 0.53],
          [x, -0.36, z],
          [x * 1.25 + 0.08 * Math.cos(i), -tail * 0.72, z * 1.22 - 0.18],
          [x * 1.5 + 0.16 * Math.sin(i), -tail, z * 1.55 - 0.38],
        ],
        [0.035, 0.079, 0.058, 0.001],
        11,
        5,
      ),
    );
  }
  build(torso, tar, shreds);
  // Raised roots and tendon bundles break up the smooth planes on the chest.
  for (let i = 0; i < 21; i++) {
    const s = i % 2 ? 1 : -1;
    const x = 0.1 + 0.021 * i;
    skin.push(
      tendon(
        [
          [s * x, 0.65, 0.12],
          [s * x * 0.56, 0.38, 0.32],
          [s * x * 0.78, -0.12, 0.23],
          [s * x, -0.66, 0.47],
        ],
        [0.025, 0.017, 0.011, 0.001],
        11,
        4,
      ),
    );
  }
  for (const s of [-1, 1]) {
    for (let j = 0; j < 7; j++) {
      const y = 0.66 - j * 0.095,
        w = 0.45 - 0.018 * j;
      bones.push(
        tendon(
          [
            [s * 0.08, y, -0.17],
            [s * w, y - 0.04, 0.06],
            [s * w * 0.72, y - 0.11, 0.29 - j * 0.017],
            [s * 0.054, y - 0.21, 0.33 - j * 0.026],
          ],
          [0.015, 0.041, 0.028, 0.002],
        ),
      );
    }
    skin.push(
      tendon(
        [
          [0, 0.59, 0],
          [s * 0.27, 0.69, 0],
          [s * 0.57, 0.54, 0.02],
        ],
        [0.21, 0.16, 0.1],
      ),
    );
    const upper = joint(torso, s * 0.54, 0.55, 0);
    const fore = joint(upper, s * 0.38, -0.92, -0.28);
    const hand = joint(fore, s * 0.04, -1.15, 0.52);
    arms.push({ s, upper, fore, hand });
    build(upper, hide, [
      tendon(
        [
          [0, 0.12, 0],
          [s * 0.1, -0.25, -0.08],
          [s * 0.3, -0.73, -0.22],
          [s * 0.38, -0.98, -0.28],
        ],
        [0.08, 0.145, 0.06, 0.096],
      ),
    ]);
    build(fore, tar, [
      tendon(
        [
          [0, 0.05, 0],
          [s * 0.04, -0.3, 0.17],
          [0, -0.96, 0.45],
          [s * 0.04, -1.24, 0.56],
        ],
        [0.08, 0.117, 0.045, 0.056],
      ),
    ]);
    const claws = [
      tendon(
        [
          [0, 0.03, 0],
          [0, -0.17, 0.06],
          [0, -0.3, 0.11],
        ],
        [0.06, 0.108, 0.04],
      ),
    ];
    for (let j = -2; j <= 2; j++) {
      const f = s * j * 0.06;
      claws.push(
        tendon(
          [
            [f * 0.5, -0.16, 0.04],
            [f, -0.32, 0.13],
            [f * 1.7, -0.62 + 0.062 * Math.abs(j), 0.22],
            [f * 1.95, -0.85 + 0.058 * Math.abs(j), 0.49],
          ],
          [0.028, 0.029, 0.015, 0.0005],
        ),
      );
    }
    build(hand, hide, claws);
    const leg = joint(torso, s * 0.17, -0.24, 0);
    legs.push({ leg, s });
    build(leg, hide, [
      tendon(
        [
          [0, 0.08, 0],
          [s * 0.1, -0.46, 0.03],
          [s * 0.16, -0.82, 0.16],
          [s * 0.25, -1.29, -0.14],
          [s * 0.27, -1.69, 0],
          [s * 0.26, -1.74, 0.32],
        ],
        [0.14, 0.15, 0.074, 0.085, 0.044, 0.01],
        28,
        9,
      ),
    ]);
    for (let j = 0; j < 24; j++) {
      const a = j * 0.15;
      const h = 0.45 + j * 0.09;
      hair.push(
        tendon(
          [
            [s * 0.12, 0.42, -0.09],
            [s * (0.36 + 0.08 * Math.sin(a)), 0.15, -a * 0.13],
            [s * (0.33 + 0.07 * Math.cos(j)), 0.12 - h * 0.55, 0.06 - a * 0.16],
            [s * (0.43 + 0.21 * Math.sin(j)), 0.14 - h, -0.04 - a * 0.16],
          ],
          [0.016, 0.028, 0.014, 0.001],
          10,
          4,
        ),
      );
    }
    for (let j = 0; j < 5; j++) {
      const w = 0.22 + j * 0.13;
      crown.push(
        tendon(
          [
            [s * 0.18, 0.21, -0.15],
            [s * w, 0.39 - j * 0.064, -0.2],
            [s * w * 1.25, 0.66 - j * 0.066, -0.28],
            [s * w * 1.42, 0.99 - j * 0.105, -0.16],
          ],
          [0.074, 0.059, 0.028, 0.001],
        ),
      );
      crown.push(
        tendon(
          [
            [s * w, 0.42 - j * 0.064, -0.2],
            [s * (w + 0.14), 0.51 - j * 0.064, -0.1],
            [s * (w + 0.21), 0.69 - j * 0.064, -0.07],
          ],
          [0.032, 0.014, 0.001],
        ),
      );
    }
    for (let j = 0; j < 6; j++) {
      skin.push(
        tendon(
          [
            [s * 0.22, 0.6 - j * 0.105, -0.12],
            [s * (0.64 + j * 0.07), 0.94 - j * 0.115, -0.55],
            [s * (1.19 + j * 0.058), 0.83 - j * 0.185, -0.37],
            [s * (1.42 + j * 0.045), 0.32 - j * 0.24, 0.1],
          ],
          [0.064, 0.034, 0.017, 0.001],
        ),
      );
    }
  }
  build(skull, tar, hair);
  build(skull, hide, crown);
  build(torso, bone, bones);
  build(torso, hide, skin);
  function haunt(t, reach, crawl) {
    const sway = Math.sin(t * 2.7);
    const snap = Math.tanh(Math.sin(t * 1.55) * 9);
    skull.rotation.set(
      0.11 + sway * 0.08 + reach * 0.19,
      0.12 * Math.cos(t * 2),
      snap * 0.24 + 0.06 * Math.sin(17 * t),
    );
    torso.rotation.x = crawl * 0.5 + 0.055 * sway;
    torso.position.y = 0.055 * sway - crawl * 0.45;
    skull.rotation.x -= crawl * 0.56;
    for (const { s, upper, fore, hand } of arms) {
      const stride = s * Math.sin(t * 8.5);
      upper.rotation.set(
        -0.09 - reach * (s > 0 ? 1.02 : 0.39) + stride * crawl * 0.6,
        0.15 * s,
        s * (0.18 + 0.16 * sway),
      );
      fore.rotation.set(
        -0.22 - reach * 0.19 - 0.38 * crawl,
        0.24 * s * sway,
        -s * 0.38,
      );
      hand.rotation.set(0.48 + 0.22 * sway, 0, -s * 0.18);
    }
    for (const { s, leg } of legs)
      leg.rotation.x = crawl * (0.22 + s * 0.87 * Math.sin(t * 8.5));
  }
  return { root, haunt };
}
