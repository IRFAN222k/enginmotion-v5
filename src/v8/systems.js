import * as T from "three";
import { group, X, PI, TAU, A } from "./geometry";
import { casting, gear } from "./mechanics";

export function ExhaustHeaders(k, bank, s, circuit) {
  const deck = k.stage(
    bank,
    "Exhaust headers " + s,
    0.61 + (s + 1) * 0.006,
    0.7,
    [0, 0.25, s * 1.86],
  );
  const p = s === 1 ? k.clip(group(deck, "Sectionable header")) : deck;
  function headerPipe(parent,points,r,mat){return circuit.route(parent,"exhaust",points,r,mat)}
  X.forEach((x, i) => {
    circuit.route(p,"exhaust",[[x,1.90,0],[x,2.01,s*.22],[x,2.15,s*.75]],.072,k.m.cast,{inner:true});
    const z = s * 0.75,
      dy = (i % 2) * 0.1,
      endX = 1.37 + (i % 2) * 0.26;
    k.box(p, [0.61, 0.32, 0.105], k.m.cast, [x, 2.15, z]);
    for (const d of [-0.245, 0.245])
      k.bolt(p, [x + d, 2.15, z + s * 0.06], "z");
    headerPipe(
      p,
      [
        [x, 2.15, z],
        [x + 0.03, 2.16, z + s * 0.26],
        [x + 0.1, 2.04, z + s * 0.42],
      ],
      0.131,
      k.m.heat,
    );
    headerPipe(
      p,
      [
        [x + 0.1, 2.04, z + s * 0.42],
        [x + 0.19, 1.81, s * (1.33 + 0.1 * i)],
        [x + 0.4, 1.17 + dy, s * (1.45 + 0.09 * i)],
        [endX, 0.7 + dy, s * (1.45 + 0.09 * i)],
      ],
      0.132,
      k.m.steel,
    );
  });
  headerPipe(
    p,
    [
      [1.34, 0.76, s * 1.57],
      [1.72, 0.7, s * 1.57],
      [2.08, 0.6, s * 1.59],
      [2.47, 0.54, s * 1.65],
    ],
    0.254,
    k.m.steel,
  );
}
export function IntakeManifold(k) {
  const base = k.stage(k.root, "Intake manifold", 0.8, 0.855, [0, 2.25, 0]);
  casting(k, base, [0, 2.16, 0], 4.95, 1.07, 0.37, k.m.dark);
  for (const s of [-1, 1]) {
    const fuel = group(base, "Fuel rail " + s);
    k.cyl(fuel, 0.056, 4.76, k.m.steel, [0, 2.39, s * 0.94], "x");
    const line = [
      [2.39, 2.39, s * 0.94],
      [2.55, 2.32, s * 0.86],
      [2.58, 2.14, s * 0.59],
      [2.28, 2.05, s * 0.37],
    ];
    k.tube(fuel, line, 0.048, k.m.rubber);
    const spline = new T.CatmullRomCurve3(line.map((p) => new T.Vector3(...p)));
    for (let j = 0; j < 2; j++) {
      const braid = Array.from({ length: 72 }, (_, i) => {
        const t = i / 71,
          p = spline.getPoint(t),
          a = t * TAU * 11 * (j ? 1 : -1);
        return [p.x + 0.05 * Math.cos(a), p.y + 0.05 * Math.sin(a), p.z];
      });
      k.tube(fuel, braid, 0.008, k.m.steel);
    }
    X.forEach((x, i) => {
      const g = k.stage(
        k.root,
        "Gold intake trumpet " + s + "/" + i,
        0.805 + i * 0.007 + (s + 1) * 0.004,
        0.862 + i * 0.009 + (s + 1) * 0.005,
        [0, 2.75 + i * 0.08, -s * 0.23],
      );
      const ox = x + s * 0.14;
      k.tube(
        g,
        [
          [ox, 1.96, s * 1.15],
          [ox, 2.07, s * 0.93],
          [ox, 2.23, s * 0.58],
          [ox, 2.48, s * 0.42],
        ],
        0.187,
        k.m.cast,
      );
      const stack = group(g, "Spun velocity stack", [ox, 2.45, s * 0.42]);
      stack.rotation.x = s * 0.075;
      k.lathe(
        stack,
        [
          [0.193, 0],
          [0.203, 0.07],
          [0.182, 0.13],
          [0.18, 0.34],
          [0.195, 0.51],
          [0.231, 0.65],
          [0.277, 0.72],
          [0.293, 0.73],
          [0.299, 0.75],
          [0.285, 0.775],
          [0.258, 0.766],
          [0.222, 0.711],
          [0.184, 0.59],
          [0.15, 0.38],
          [0.152, 0.04],
          [0.193, 0],
        ],
        k.m.gold,
      );
      k.cyl(stack, 0.149, 0.016, k.m.dark, [0, 0.072, 0]);
      k.lathe(
        stack,
        [
          [0.204, -0.008],
          [0.213, -0.008],
          [0.213, 0.012],
          [0.204, 0.012],
        ],
        k.m.steel,
        [0, 0.05, 0],
      );
      k.cyl(fuel, 0.056, 0.25, k.m.dark, [ox, 2.29, s * 0.94]);
      k.box(fuel, [0.099, 0.083, 0.085], k.m.candy, [ox, 2.36, s * 1.0]);
    });
  }
}

// Closed outer tangent track with straight runs and true pulley wrap arcs.
function track(pulleys, x) {
  const sides = pulleys.map(([y, z, r], i) => {
    const [ny, nz, nr] = pulleys[(i + 1) % pulleys.length];
    return (
      Math.atan2(nz - z, ny - y) -
      Math.acos((r - nr) / Math.hypot(nz - z, ny - y))
    );
  });
  const path = new T.CurvePath();
  const point = (y, z, r, a) =>
    new T.Vector3(x, y + r * Math.cos(a), z + r * Math.sin(a));
  for (let i = 0; i < pulleys.length; i++) {
    const [y, z, r] = pulleys[i],
      prev = (i + pulleys.length - 1) % pulleys.length,
      start = sides[prev],
      end = sides[i],
      span = (end - start + TAU) % TAU;
    let p = point(y, z, r, start);
    for (let j = 1; j <= 18; j++) {
      const q = point(y, z, r, start + (span * j) / 18);
      path.add(new T.LineCurve3(p, q));
      p = q;
    }
    const [ny, nz, nr] = pulleys[(i + 1) % pulleys.length];
    path.add(new T.LineCurve3(p, point(ny, nz, nr, end)));
  }
  return path;
}
function movingTread(k, g, name, path, count, size, material) {
  const obj = new T.InstancedMesh(new T.BoxGeometry(...size), material, count),
    dummy = new T.Object3D();
  obj.name = name;
  obj.frustumCulled = false;
  g.add(obj);
  k.dynamic.add(obj);
  const length = path.getLength();
  const samples = Array.from({ length: 512 }, (_, i) =>
    path.getPointAt(i / 512),
  );
  function update(phase) {
    for (let i = 0; i < count; i++) {
      const v = ((((i / count + phase / length) % 1) + 1) % 1) * 512,
        n = Math.floor(v),
        p = samples[n],
        q = samples[(n + 1) % 512];
      dummy.position.lerpVectors(p, q, v - n);
      dummy.rotation.x = Math.atan2(q.z - p.z, q.y - p.y);
      dummy.updateMatrix();
      obj.setMatrixAt(i, dummy.matrix);
    }
    obj.instanceMatrix.needsUpdate = true;
  }
  update(0);
  return {
    update,
    dispose() {
      obj.geometry.dispose();
      obj.dispose();
    },
  };
}
export function TimingSystem(k) {
  const mount = k.stage(k.root, "Timing chains", 0.64, 0.7, [1.02, 0.24, 0]),
    rotors = [],
    tracks = [];
  // Each bank has a crank sprocket and a separate chain for its cam pair.
  for (const s of [-1, 1]) {
    const x = 2.6 + s * 0.12;
    const pulleys = [
      [0, 0, 0.123],
      ...[-0.288, 0.288].map((z) => [
        2.66 * Math.cos(A) - z * s * Math.sin(A),
        s * 2.66 * Math.sin(A) + z * Math.cos(A),
        0.246,
      ]),
    ];
    const cy = pulleys.reduce((a, p) => a + p[0], 0) / 3,
      cz = pulleys.reduce((a, p) => a + p[1], 0) / 3;
    pulleys.sort(
      (a, b) =>
        Math.atan2(a[1] - cz, a[0] - cy) - Math.atan2(b[1] - cz, b[0] - cy),
    );
    const path = track(pulleys, x);
    const gearGroup = k.moving(mount, "Timing crank sprocket " + s, [x, 0, 0]);
    gear(k, gearGroup, "Crank sprocket", [0, 0, 0], 0.123, 12);
    rotors.push({ node: gearGroup, ratio: 1 });
    tracks.push(
      movingTread(
        k,
        mount,
        "Timing chain " + s,
        path,
        112,
        [0.074, 0.071, 0.038],
        k.m.steel,
      ),
    );
  }
  return { rotors, tracks };
}
export function AccessoryDrive(k) {
  const mount = k.stage(
      k.root,
      "Accessory drive",
      0.85,
      0.935,
      [1.84, 0.45, 0],
    ),
    rotors = [];
  const beltPlane = 3.08;
  const pulleys = [
    [0, 0, 0.39],
    [0.45, -1.02, 0.285],
    [1.39, -0.15, 0.29],
    [1.05, 0.92, 0.235],
  ];
  const cy = 0.75,
    cz = 0;
  pulleys.sort(
    (a, b) =>
      Math.atan2(a[1] - cz, a[0] - cy) - Math.atan2(b[1] - cz, b[0] - cy),
  );
  for (const [y, z, r] of pulleys) {
    const rotor = k.moving(mount, "Machined pulley", [beltPlane, y, z]);
    rotors.push({ node: rotor, ratio: 0.39 / r });
    k.lathe(
      rotor,
      [
        [0.08, -0.12],
        [r + 0.018, -0.12],
        [r + 0.018, -0.094],
        [r, -0.09],
        [r, 0.09],
        [r + 0.018, 0.094],
        [r + 0.018, 0.12],
        [0.08, 0.12],
      ],
      k.m.dark,
      undefined,
      "x",
    );
    k.cyl(rotor, 0.092, 0.275, k.m.steel, [0, 0, 0], "x", 6);
    for (let i = 0; i < 3; i++)
      k.bolt(
        rotor,
        [
          0.125,
          0.63 * r * Math.cos((i * TAU) / 3),
          0.63 * r * Math.sin((i * TAU) / 3),
        ],
        "x",
        0.65,
      );
  }
  const path = track(pulleys, beltPlane),
    length = path.getLength(),
    points = Array.from({ length: 120 }, (_, i) => path.getPointAt(i / 119));
  const verts = [],
    uv = [],
    indices = [];
  points.forEach((p, i) => {
    for (const dx of [-0.091, 0.091]) {
      verts.push(p.x + dx, p.y, p.z);
      uv.push(dx + 0.1, i / 119);
    }
    if (i) {
      let n = i * 2;
      indices.push(n - 2, n - 1, n, n, n - 1, n + 1);
    }
  });
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(verts, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setIndex(indices);
  g.computeVertexNormals();
  k.m.rubber.side = T.DoubleSide;
  k.mesh(mount, g, k.m.rubber);
  const tracks = [
    movingTread(
      k,
      mount,
      "Accessory belt ribs",
      path,
      Math.ceil(length / 0.085),
      [0.183, 0.023, 0.024],
      k.m.dark,
    ),
  ];
  const alt = group(mount, "Alternator", [2.7, 1.05, 0.92]);
  k.cyl(alt, 0.28, 0.46, k.m.dark, [0, 0, 0], "x");
  for (const x of [-0.23, 0.21])
    k.cyl(alt, 0.356, 0.066, k.m.cast, [x, 0, 0], "x");
  for (let i = 0; i < 14; i++) {
    const a = (i * TAU) / 14,
      l = group(alt, "Alternator winding");
    l.rotation.x = a;
    k.box(l, [0.35, 0.068, 0.09], k.m.copper, [0, 0.304, 0]);
    k.box(l, [0.45, 0.045, 0.053], k.m.cast, [0, 0.35, 0.046]);
  }
  k.cyl(mount, 0.28, 0.44, k.m.cast, [2.73, 1.39, -0.15], "x");
  k.tube(
    mount,
    [
      [2.69, 1.55, -0.14],
      [2.7, 1.89, -0.38],
      [2.47, 2.01, -0.68],
      [2.23, 1.94, -0.93],
    ],
    0.103,
    k.m.rubber,
  );
  k.box(mount, [0.26, 0.17, 1.15], k.m.cast, [2.77, 0.61, -0.63]);
  const sensor = group(mount, "Crank position sensor", [2.81, 0.34, 0.26]);
  k.cyl(sensor, 0.056, 0.12, k.m.steel, undefined, "x");
  k.box(sensor, [0.105, 0.12, 0.14], k.m.rubber, [0.088, 0, 0]);
  k.tube(
    sensor,
    [
      [0.11, 0.04, 0],
      [0.12, 0.16, 0.14],
      [-0.02, 0.34, 0.23],
      [-0.19, 0.48, 0.23],
    ],
    0.021,
    k.m.rubber,
  );
  k.box(mount, [0.2, 0.12, 0.21], k.m.dark, [2.62, 0.82, 0.49]);
  k.bolt(mount, [2.69, 0.9, 0.49], "y", 0.8);
  const cover = k.clip(group(mount, "Timing cover"));
  const shape = new T.Shape();
  shape.moveTo(-0.33, -0.28);
  shape.quadraticCurveTo(-0.53, 0, -0.28, 0.35);
  shape.lineTo(1.44, 2.22);
  shape.quadraticCurveTo(1.79, 2.37, 1.99, 2.02);
  shape.lineTo(0.67, 0.15);
  shape.quadraticCurveTo(0.54, 0, 0.67, -0.15);
  shape.lineTo(1.99, -2.02);
  shape.quadraticCurveTo(1.78, -2.38, 1.44, -2.22);
  shape.closePath();
  k.extrusion(cover, shape, 0.092, k.m.candy, [2.8, 0, 0], "yz");
  return { tracks, rotors };
}
