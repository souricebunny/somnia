import * as T from "three";

function fabric(color) {
  return new T.MeshStandardMaterial({ color, roughness: 0.85 });
}
const cotton = fabric(0xc56b29),
  shade = fabric(0x91491f),
  denim = fabric(0x242536);
const shoes = fabric(0x171721),
  skin = fabric(0xbc8466),
  cream = fabric(0xebd8ae);
const sphere = new T.SphereGeometry(1, 18, 14);
function joint(parent, x, y, z) {
  const group = new T.Group();
  parent.add(group);
  group.position.set(x, y, z);
  return group;
}
function piece(parent, mat, x, y, z, w, h, d) {
  const mesh = new T.Mesh(sphere, mat);
  mesh.scale.set(w, h, d);
  mesh.position.set(x, y, z);
  parent.add(mesh);
  mesh.castShadow = true;
  return mesh;
}
function cloth(parent, material, shape) {
  const geo = new T.LatheGeometry(
    shape.map(([r, y]) => new T.Vector2(r, y)),
    24,
  );
  const vertices = geo.attributes.position;
  for (let i = 0; i < vertices.count; i++) {
    const x = vertices.getX(i),
      y = vertices.getY(i),
      z = vertices.getZ(i);
    vertices.setZ(
      i,
      z + 0.009 * Math.sin(y * 39 + 7 * x) + 0.007 * Math.sin(y * 28 + 11 * x),
    );
  }
  geo.computeVertexNormals();
  const mesh = new T.Mesh(geo, material);
  mesh.castShadow = true;
  parent.add(mesh);
  return mesh;
}
export function dreamer() {
  const root = new T.Group();
  const hips = joint(root, 0, 1.14, 0);
  const torso = joint(hips, 0, 0, 0);
  const jacket = cloth(torso, cotton, [
    [0, -0.09],
    [0.251, -0.08],
    [0.265, 0.01],
    [0.303, 0.05],
    [0.268, 0.18],
    [0.34, 0.61],
    [0.31, 0.72],
    [0.16, 0.83],
    [0, 0.84],
  ]);
  jacket.scale.z = 0.76;
  piece(torso, shade, 0, 0.716, 0.035, 0.345, 0.111, 0.259);
  piece(torso, cotton, 0, 0.77, 0.03, 0.36, 0.104, 0.265);
  const hood = joint(torso, 0, 0.93, 0);
  piece(hood, cotton, 0, 0.069, 0.027, 0.264, 0.316, 0.277);
  piece(hood, shade, 0, 0.04, -0.161, 0.218, 0.27, 0.132);
  piece(hood, shoes, 0, 0.05, -0.18, 0.204, 0.247, 0.132);
  const seam = new T.Mesh(new T.TorusGeometry(0.298, 0.006, 5, 32), shade);
  seam.rotation.y = Math.PI / 2;
  seam.position.set(0, 0.07, 0.012);
  seam.scale.set(0.98, 1.065, 1);
  hood.add(seam);
  const limbs = [];
  for (const s of [-1, 1]) {
    const upper = joint(torso, 0.305 * s, 0.625, 0);
    piece(upper, cotton, s * 0.039, -0.165, 0, 0.131, 0.266, 0.14);
    const elbow = joint(upper, s * 0.049, -0.387, 0);
    piece(elbow, cotton, 0, -0.17, 0, 0.114, 0.253, 0.108);
    piece(elbow, shade, 0, -0.37, 0, 0.088, 0.068, 0.087);
    piece(elbow, skin, 0, -0.48, -0.01, 0.071, 0.125, 0.081);
    const leg = joint(hips, 0.139 * s, 0, 0);
    piece(leg, denim, 0, -0.235, 0, 0.144, 0.359, 0.152);
    const knee = joint(leg, 0, -0.52, 0);
    piece(knee, denim, 0, -0.208, 0, 0.119, 0.319, 0.119);
    piece(knee, shoes, 0, -0.488, -0.072, 0.115, 0.113, 0.191);
    piece(knee, cream, 0, -0.553, -0.072, 0.116, 0.047, 0.197);
    limbs.push({ upper, elbow, leg, knee, s });
  }
  const shadow = new T.Mesh(
    new T.PlaneGeometry(2.4, 3.4),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader:
        "varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader:
        "varying vec2 v; void main(){gl_FragColor=vec4(0.,0.,0.,.85*pow(max(0.,1.-length(v-.5)*2.),2.));}",
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  function pose(t, fall, jump, lean, still) {
    const gait = still ? 0 : 1 - fall;
    const phase = t * 12.6;
    hips.position.y =
      1.14 + 0.074 * Math.abs(Math.cos(phase)) * gait + 0.02 * Math.sin(t * 3);
    hips.rotation.x = -fall * 1.22;
    torso.rotation.set(
      -0.18 * gait,
      0.16 * Math.cos(phase) * gait,
      -lean * 0.22,
    );
    hood.rotation.y = 0.12 * Math.sin(t * 2);
    for (const { s, upper, elbow, leg, knee } of limbs) {
      const stride = Math.sin(phase) * s * gait;
      leg.rotation.set(
        0.87 * stride + jump * (s === 1 ? 1.22 : 0.52),
        0,
        s * (0.066 + fall * 0.3),
      );
      knee.rotation.x =
        -0.08 -
        gait * Math.max(0, -s * Math.cos(phase)) * 1.3 -
        jump * 0.96 -
        fall * (0.37 + 0.23 * s * Math.sin(t * 4));
      upper.rotation.set(
        -0.94 * stride - 0.47 * gait + 0.33 * jump,
        0,
        s * (0.14 + fall * (1.44 + 0.18 * Math.sin(t * 4)) + jump * 0.71),
      );
      elbow.rotation.x = 0.16 + gait * 1.17 + fall * 0.27;
    }
  }
  return { root, pose, shadow };
}
