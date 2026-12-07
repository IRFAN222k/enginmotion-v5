import * as T from "three";
import {
  group,
  outline,
  deckShape,
  X,
  A,
  PI,
  TAU,
  throws,
  fireDegrees,
} from "./geometry";

// Longitudinal casting sections with a rounded superellipse and tapered end caps.
function casting(k, p, pos, length, width, height, mat, exponent = 0.62) {
  const vertices = [],
    uv = [],
    indices = [],
    rings = [
      [-0.5, 0.66],
      [-0.485, 0.86],
      [-0.45, 0.98],
      [-0.29, 1],
      [0, 1.035],
      [0.3, 1],
      [0.46, 0.96],
      [0.49, 0.8],
      [0.5, 0.59],
    ],
    n = 40;
  rings.forEach(([station, scale], j) => {
    for (let i = 0; i <= n; i++) {
      const a = (i * TAU) / n,
        c = Math.cos(a),
        s = Math.sin(a);
      vertices.push(
        station * length,
        (Math.sign(c) * Math.abs(c) ** exponent * height * scale) / 2,
        (Math.sign(s) * Math.abs(s) ** exponent * width * scale) / 2,
      );
      uv.push(j / (rings.length - 1), i / n);
      if (j && i) {
        const b = j * (n + 1) + i;
        indices.push(b - n - 2, b - 1, b, b - n - 2, b, b - n - 1);
      }
    }
  });
  // Face winding of the longitudinal strip follows the outward radial normals.
  for (let i = 0; i < indices.length; i += 3)
    [indices[i + 1], indices[i + 2]] = [indices[i + 2], indices[i + 1]];
  for (const j of [0, rings.length - 1]) {
    const base = vertices.length / 3;
    vertices.push(rings[j][0] * length, 0, 0);
    uv.push(0.5, 0.5);
    for (let i = 0; i < n; i++) {
      const v = j * (n + 1) + i;
      indices.push(base, j ? v : v + 1, j ? v + 1 : v);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setIndex(indices);
  g.computeVertexNormals();
  return k.mesh(p, g, mat, pos);
}
export function EngineBlock(k) {
  const { m } = k,
    pan = k.stage(k.root, "Ribbed oil pan", 0, 0.075, [0, -1.35, 0]);
  casting(k, pan, [0, -0.84, 0], 5.15, 1.78, 0.72, m.dark);
  k.extrusion(pan, deckShape(1.95, 5.24), 0.09, m.cast, [0, -0.52, 0]);
  for (let i = -6; i <= 6; i++)
    k.box(pan, [0.075, 0.35, 1.72], m.dark, [i * 0.35, -0.91, 0]);
  for (const z of [-0.85, 0.85])
    for (let i = -3; i <= 3; i++) k.bolt(pan, [i * 0.69, -0.456, z]);
  const body = k.stage(k.root, "Split crankcase", 0.02, 0.1, [0, -0.78, -0.56]);
  for (const side of [-1, 1]) {
    const wall = group(body, "Crankcase skirt");
    if (side > 0) k.clip(wall);
    const yz = [
      [-0.46, 0.72],
      [-0.45, 0.98],
      [0.07, 1.1],
      [0.51, 0.79],
      [0.58, 0.55],
      [0.19, 0.82],
    ].map(([y, z]) => [y, side * z]);
    k.extrusion(wall, outline(yz), 4.98, m.cast, [0, 0, 0], "yz");
    X.forEach((x) => {
      k.tube(
        wall,
        [
          [x - 0.39, -0.35, side * 0.96],
          [x - 0.21, 0.05, side * 1.06],
          [x, 0.43, side * 0.85],
        ],
        0.056,
        m.cast,
      );
    });
  }
  const pump = k.stage(k.root, "Oil pump", 0.035, 0.095, [1, -0.5, 0]);
  k.cyl(pump, 0.32, 0.21, m.cast, [2.57, -0.29, 0], "x");
  k.tube(
    pump,
    [
      [2.57, -0.36, 0],
      [2.24, -0.64, 0],
      [1.76, -0.7, 0.31],
    ],
    0.084,
    m.dark,
  );
}
function gear(k, p, name, pos, r, count) {
  const g = group(p, name, pos);
  k.cyl(g, r * 0.97, 0.115, k.m.dark, [0, 0, 0], "x");
  k.cyl(g, r * 0.5, 0.15, k.m.steel, [0, 0, 0], "x");
  for (let j = 0; j < count; j++) {
    const a = (j * TAU) / count;
    const t = k.box(
      g,
      [0.115, 0.065, 0.056],
      k.m.steel,
      [0, r * Math.cos(a), r * Math.sin(a)],
      0.009,
    );
    t.rotation.x = a;
  }
  return g;
}
export function Crankshaft(k) {
  const { m } = k,
    lower = k.stage(k.root, "Main bearings", 0.1, 0.185, [-0.6, -0.73, 0]);
  for (const x of [-2.43, -1.2, 0, 1.2, 2.43]) {
    k.lathe(
      lower,
      [
        [0.154, -0.11],
        [0.226, -0.11],
        [0.226, 0.11],
        [0.154, 0.11],
      ],
      m.copper,
      [x, 0, 0],
      "x",
    );
    k.box(lower, [0.19, 0.13, 0.55], m.dark, [x, -0.23, 0]);
    for (const z of [-0.21, 0.21]) k.bolt(lower, [x, -0.15, z]);
  }
  const carrier = k.stage(
    k.root,
    "Rotating assembly",
    0.12,
    0.225,
    [-1.85, 0.04, 0],
  );
  const shaft = k.moving(carrier, "Crankshaft");
  for (const x of [-2.43, -1.2, 0, 1.2, 2.43])
    k.cyl(shaft, 0.15, 0.51, m.steel, [x, 0, 0], "x");
  X.forEach((x, i) => {
    const g = group(shaft, "Crank throw", [x, 0, 0]);
    g.rotation.x = throws[i];
    k.cyl(g, 0.131, 0.65, m.steel, [0, 0.28, 0], "x");
    for (const dx of [-0.37, 0.37]) {
      const s = new T.Shape();
      s.moveTo(0.33, -0.13);
      s.quadraticCurveTo(0.49, 0, 0.33, 0.13);
      s.lineTo(-0.13, 0.41);
      s.bezierCurveTo(-0.56, 0.43, -0.56, -0.43, -0.13, -0.41);
      s.closePath();
      k.extrusion(g, s, 0.17, m.dark, [dx, 0, 0], "yz");
      k.cyl(g, 0.165, 0.185, m.steel, [dx, 0.28, 0], "x");
    }
  });
  const wheel = k.stage(
      k.root,
      "Flywheel and harmonic balancer",
      0.17,
      0.25,
      [-1.15, 0.23, 0],
    ),
    fly = k.moving(wheel, "Flywheel");
  gear(k, fly, "Starter ring", [-2.78, 0, 0], 0.75, 60);
  k.cyl(fly, 0.64, 0.145, m.cast, [-2.81, 0, 0], "x");
  for (let i = 0; i < 8; i++)
    k.bolt(
      fly,
      [-2.91, 0.34 * Math.cos((i * PI) / 4), 0.34 * Math.sin((i * PI) / 4)],
      "x",
    );
  k.lathe(
    fly,
    [
      [0.11, -0.21],
      [0.41, -0.21],
      [0.44, -0.16],
      [0.44, -0.08],
      [0.4, -0.07],
      [0.4, 0.06],
      [0.44, 0.07],
      [0.44, 0.18],
      [0.11, 0.18],
    ],
    m.dark,
    [2.68, 0, 0],
    "x",
  );
  return { shaft, fly };
}
export function PistonAssembly(k, bank, s, i) {
  const x = X[i],
    { m } = k,
    idx = 2 * i + (s === 1 ? 1 : 2),
    lag = (idx - 1) * 0.008;
  const lower = k.stage(bank, "Rod assembly " + idx, 0.25 + lag, 0.335 + lag, [
    0.19 * s,
    1.18 + 0.08 * i,
    0.63 * s,
  ]);
  const upper = k.stage(
    bank,
    "Piston assembly " + idx,
    0.26 + lag,
    0.344 + lag,
    [0.19 * s, 1.66 + 0.08 * i, 0.63 * s],
  );
  const rod = k.moving(lower, "Connecting rod " + idx, [x, 0, 0]),
    piston = k.moving(upper, "Piston " + idx, [x, 1.33, 0]);
  const web = outline([
    [0.1, -0.135],
    [1.22, -0.071],
    [1.26, 0.069],
    [0.1, 0.135],
  ]);
  k.extrusion(rod, web, 0.105, m.cast, [0, 0, 0], "yz", 0.014);
  for (const z of [-0.065, 0.065])
    k.box(rod, [0.14, 1.04, 0.026], m.steel, [0, 0.69, z]);
  for (const [y, r, inner] of [
    [0, 0.196, 0.132],
    [1.33, 0.12, 0.079],
  ])
    k.lathe(
      rod,
      [
        [inner, -0.095],
        [r, -0.095],
        [r, 0.095],
        [inner, 0.095],
      ],
      m.steel,
      [0, y, 0],
      "x",
    );
  const profile = [
    [0.37, -0.19],
    [0.419, -0.17],
    [0.426, 0.077],
    [0.41, 0.082],
    [0.41, 0.102],
    [0.427, 0.106],
    [0.427, 0.145],
    [0.41, 0.148],
    [0.41, 0.17],
    [0.428, 0.175],
    [0.428, 0.211],
    [0.413, 0.216],
    [0.413, 0.235],
    [0.427, 0.241],
    [0.421, 0.273],
    [0.39, 0.283],
    [0.29, 0.265],
    [0, 0.265],
  ];
  k.lathe(piston, profile, m.cast);
  [0.093, 0.16, 0.226].forEach((y, j) => {
    const ring = k.lathe(
      piston,
      [
        [0.412, -0.009],
        [0.431, -0.009],
        [0.431, 0.009],
        [0.412, 0.009],
      ],
      m.dark,
      [0, y, 0],
      "y",
      TAU - 0.04,
    );
    ring.name = "Piston ring " + idx + "." + (j + 1);
    ring.rotation.y = j * 2.1;
  });
  k.cyl(piston, 0.078, 0.837, m.steel, [0, 0, 0], "x");
  return {
    s,
    i,
    idx,
    x,
    rod,
    piston,
    fire: (fireDegrees[s === 1 ? 1 : 0][i] * PI) / 180,
  };
}
export function CylinderBank(k, bank, s) {
  const { m } = k,
    body = k.stage(
      bank,
      "Cylinder bank " + s,
      0.4 + (s + 1) * 0.008,
      0.485 + (s + 1) * 0.0075,
      [0, 1.78, s * 0.25],
    );
  const shells = group(body, "Bored aluminium casting");
  if (s > 0) k.clip(shells, "shell");
  for (const x of X) {
    k.lathe(
      shells,
      [
        [0.438, -0.65],
        [0.536, -0.65],
        [0.559, -0.55],
        [0.566, 0.56],
        [0.59, 0.62],
        [0.59, 0.66],
        [0.438, 0.66],
        [0.438, -0.65],
      ],
      m.cast,
      [x, 1.26, 0],
    );
    k.lathe(
      shells,
      [
        [0.433, -0.64],
        [0.442, -0.64],
        [0.442, 0.66],
        [0.433, 0.66],
        [0.433, -0.64],
      ],
      m.steel,
      [x, 1.26, 0],
    );
    for (const z of [-0.48, 0.48])
      for (const d of [-1, 1])
        k.tube(
          shells,
          [
            [x + d * 0.47, 0.66, z * 0.75],
            [x + d * 0.34, 1.2, z],
            [x + d * 0.48, 1.85, z],
          ],
          0.057,
          m.cast,
        );
  }
  for (const y of [0.65, 1.88])
    k.extrusion(
      shells,
      deckShape(
        1.25,
        5.04,
        X.map((x) => [x, 0, 0.452]),
      ),
      0.103,
      m.cast,
      [0, y, 0],
    );
}
export function CylinderHead(k, bank, s) {
  const head = k.stage(
    bank,
    "Cylinder head " + s,
    0.5 + (s + 1) * 0.006,
    0.581 + (s + 1) * 0.008,
    [0, 2.24, -s * 0.12],
  );
  const casing = group(head, "Milled head");
  if (s > 0) k.clip(casing, "shell");
  const bores = X.map((x) => [x, 0, 0.426]);
  k.extrusion(
    casing,
    deckShape(1.34, 5.12, bores),
    0.034,
    k.m.dark,
    [0, 1.964, 0],
  );
  k.extrusion(
    casing,
    deckShape(1.37, 5.15, bores),
    0.24,
    k.m.cast,
    [0, 2.12, 0],
  );
  for (const z of [-0.58, 0.58])
    for (const x of X) k.bolt(casing, [x + 0.35, 2.262, z]);
  return head;
}
export function ValveTrain(k, head, bank, s, cyl) {
  const { m } = k,
    { x, i } = cyl;
  const valves = [];
  for (const side of [-1, 1])
    for (const dx of [-0.17, 0.17]) {
      const mount = group(head, "Valve guide", [x + dx, 2.014, side * 0.195]);
      mount.rotation.x = side * 0.17;
      const stem = k.moving(
        mount,
        (side === -s ? "Intake valve " : "Exhaust valve ") + cyl.idx,
      );
      k.lathe(
        stem,
        [
          [0, 0],
          [0.122, 0],
          [0.124, 0.023],
          [0.055, 0.044],
          [0.029, 0.1],
          [0.029, 0.53],
          [0, 0.53],
        ],
        m.steel,
      );
      k.cyl(stem, 0.1, 0.035, m.dark, [0, 0.49, 0]);
      const spring = k.moving(mount, "Valve spring", [0, 0.2, 0]);
      const geo = k.geometry(
        "spring",
        () =>
          new T.TubeGeometry(
            new T.CatmullRomCurve3(
              Array.from({ length: 97 }, (_, j) => {
                const a = (j * TAU) / 16;
                return new T.Vector3(
                  0.07 * Math.cos(a),
                  (0.28 * j) / 96,
                  0.07 * Math.sin(a),
                );
              }),
            ),
            84,
            0.012,
            6,
            false,
          ),
      );
      k.mesh(spring, geo, m.steel);
      valves.push({ stem, spring, intake: side === -s });
    }
  const plug = group(head, "Spark plug " + cyl.idx, [x, 2.24, 0]);
  k.cyl(plug, 0.068, 0.28, m.steel);
  k.cyl(plug, 0.087, 0.09, m.steel, [0, 0.11, 0], "y", 6);
  k.lathe(
    plug,
    [
      [0.056, 0.14],
      [0.061, 0.15],
      [0.06, 0.21],
      [0.073, 0.22],
      [0.058, 0.245],
      [0.072, 0.255],
      [0.055, 0.28],
      [0.056, 0.32],
      [0.034, 0.34],
    ],
    m.ceramic,
  );
  return valves;
}
export function Camshafts(k, bank, s, cylinders) {
  const carriage = k.stage(bank, "Camshaft carriers " + s, 0.6, 0.674, [
    0,
    2.08,
    s * 0.34,
  ]);
  return [-1, 1].map((side) => {
    const cam = k.moving(carriage, "Camshaft " + s + "/" + side, [
      0,
      2.66,
      side * 0.288,
    ]);
    k.cyl(cam, 0.069, 5.12, k.m.steel, [0, 0, 0], "x");
    for (const c of cylinders)
      for (const d of [-0.17, 0.17]) {
        const lobe = group(cam, "Cam lobe", [c.x + d, 0, 0]);
        const peak = c.fire + (side === -s ? 2.5 : 1.5) * PI;
        lobe.rotation.x = PI - peak / 2;
        const shape = new T.Shape();
        shape.moveTo(-0.104, 0);
        shape.bezierCurveTo(-0.104, -0.14, 0.06, -0.17, 0.175, -0.046);
        shape.quadraticCurveTo(0.239, 0, 0.174, 0.046);
        shape.bezierCurveTo(0.06, 0.17, -0.104, 0.14, -0.104, 0);
        k.extrusion(lobe, shape, 0.105, k.m.steel, [0, 0, 0], "yz", 0.009);
      }
    gear(k, cam, "Cam sprocket", [2.6, 0, 0], 0.24, 24);
    for (const x of [-2.25, -1.2, 0, 1.2, 2.25])
      k.lathe(
        carriage,
        [
          [0.075, -0.059],
          [0.117, -0.059],
          [0.117, 0.059],
          [0.075, 0.059],
        ],
        k.m.cast,
        [x, 2.66, side * 0.288],
        "x",
      );
    return cam;
  });
}
export function Covers(k, bank, s) {
  const g = k.stage(
    bank,
    "Racing-red valve cover " + s,
    0.7 + (s + 1) * 0.009,
    0.78 + (s + 1) * 0.01,
    [0, 2.11, s * 0.48],
  );
  const p = s === 1 ? k.clip(group(g, "Sectionable valve cover")) : g;
  k.extrusion(p, deckShape(1.52, 5.16), 0.064, k.m.rubber, [0, 2.75, 0]);
  casting(k, p, [0, 2.96, 0], 5.25, 1.53, 0.43, k.m.red, 0.48);
  for (const z of [-0.43, 0.43]) {
    casting(k, p, [0, 3.13, z], 4.91, 0.46, 0.24, k.m.red, 0.59);
    for (const d of [-0.069, 0.069])
      k.box(p, [4.23, 0.017, 0.026], k.m.steel, [0, 3.252, z + d]);
  }
  X.forEach((x) => {
    k.box(p, [0.46, 0.098, 0.32], k.m.dark, [x, 3.18, 0]);
    k.tube(
      p,
      [
        [x, 3.21, 0.12],
        [x + 0.13, 3.23, 0.19],
        [x + 0.32, 3.18, 0.23],
      ],
      0.027,
      k.m.rubber,
    );
  });
  for (const x of [-2.34, -1.22, 0, 1.22, 2.34])
    for (const z of [-0.64, 0.64]) k.bolt(p, [x, 3.114, z]);
}
export { casting, gear };
