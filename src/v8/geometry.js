import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

export const PI = Math.PI,
  TAU = PI * 2,
  X = [-1.8, -0.6, 0.6, 1.8],
  A = PI / 4;
export const throws = [45, 135, -45, -135].map((a) => (a * PI) / 180);
export const fireDegrees = [
  [630, 180, 360, 90],
  [0, 270, 450, 540],
];
export function materials() {
  const metal = (color, roughness, metalness = 0.88) =>
    new T.MeshStandardMaterial({ color, roughness, metalness });
  const data = new Uint8Array(128 * 128 * 4);
  for (let j = 0; j < 128; j++)
    for (let i = 0; i < 128; i++) {
      const n =
        188 +
        25 * Math.sin(j * 2.7 + i * 0.035) +
        24 * Math.cos(i * 20.2 + j * 13.9);
      data.set([n, n, n, 255], (j * 128 + i) * 4);
    }
  const texture = new T.DataTexture(data, 128, 128);
  texture.wrapS = texture.wrapT = T.RepeatWrapping;
  texture.magFilter = T.LinearFilter;
  texture.minFilter = T.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  const m = {
    steel: metal("#C5CCD3", 0.23),
    cast: metal("#92999F", 0.47, 0.82),
    dark: metal("#25282D", 0.36),
    gold: metal("#C99A43", 0.27),
    copper: metal("#B87333", 0.31),
    rubber: metal("#111111", 0.84, 0.01),
    ceramic: metal("#eee9dc", 0.22, 0.02),
    heat: metal("#937559", 0.31),
    red: new T.MeshPhysicalMaterial({
      color: "#B70C20",
      roughness: 0.26,
      metalness: 0.55,
      clearcoat: 0.9,
      clearcoatRoughness: 0.13,
    }),
    candy: metal("#850C19", 0.3, 0.52),
  };
  m.cast.bumpMap = texture;
  m.cast.bumpScale = 0.002;
  m.steel.roughnessMap = texture;
  m.gold.roughnessMap = texture;
  return { m, texture };
}
export function group(parent, name, pos = [0, 0, 0]) {
  const g = new T.Group();
  g.name = name;
  g.position.fromArray(pos);
  parent.add(g);
  return g;
}
export function kit() {
  const { m, texture } = materials(),
    cache = new Map(),
    root = new T.Group();
  root.name = "Signature V8";
  const stages = [],
    dynamic = new Set([root]),
    matCopies = new Map(),
    sectionPlanes = {
      shell: new T.Plane(new T.Vector3(0, Math.SQRT1_2, -Math.SQRT1_2), 10),
      exterior: new T.Plane(new T.Vector3(0, 0, -1), 10),
    };
  function geometry(key, make) {
    if (!cache.has(key)) cache.set(key, make());
    return cache.get(key);
  }
  function mesh(parent, geo, mat, pos = [0, 0, 0], rot = [0, 0, 0]) {
    const obj = new T.Mesh(geo, mat);
    obj.position.fromArray(pos);
    obj.rotation.set(...rot);
    parent.add(obj);
    return obj;
  }
  function cyl(p, r, h, mat, pos, axis = "y", n = 40) {
    return mesh(
      p,
      geometry(["c", r, h, n].join(), () => new T.CylinderGeometry(r, r, h, n)),
      mat,
      pos,
      axis === "x" ? [0, 0, PI / 2] : axis === "z" ? [PI / 2, 0, 0] : undefined,
    );
  }
  function box(p, size, mat, pos, r = 0.045) {
    return mesh(
      p,
      geometry(
        ["b", ...size, r].join(),
        () =>
          new RoundedBoxGeometry(
            ...size,
            2,
            Math.min(r, Math.min(...size) * 0.45),
          ),
      ),
      mat,
      pos,
    );
  }
  function lathe(p, profile, mat, pos, axis = "y", arc = TAU) {
    return mesh(
      p,
      geometry(
        ["l", profile, arc].join(),
        () =>
          new T.LatheGeometry(
            profile.map(([r, y]) => new T.Vector2(r, y)),
            48,
            0,
            arc,
          ),
      ),
      mat,
      pos,
      axis === "x" ? [0, 0, -PI / 2] : undefined,
    );
  }
  function tube(p, points, r, mat) {
    return mesh(
      p,
      geometry(
        ["t", points, r].join(),
        () =>
          new T.TubeGeometry(
            new T.CatmullRomCurve3(points.map((v) => new T.Vector3(...v))),
            36,
            r,
            14,
            false,
          ),
      ),
      mat,
    );
  }
  function extrusion(
    p,
    shape,
    depth,
    material,
    pos,
    plane = "xz",
    bevel = 0.025,
  ) {
    const geo = new T.ExtrudeGeometry(shape, {
      depth,
      curveSegments: 22,
      bevelSize: bevel,
      bevelThickness: bevel,
      bevelSegments: 3,
    });
    geo.translate(0, 0, -depth / 2);
    if (plane === "xz") geo.rotateX(-PI / 2);
    else if (plane === "yz") {
      geo.rotateZ(PI / 2);
      geo.rotateY(PI / 2);
    }
    return mesh(p, geo, material, pos);
  }
  function bolt(p, pos, axis = "y", size = 1) {
    const g = group(p, "Socket screw", pos);
    g.scale.setScalar(size);
    if (axis === "x") g.rotation.z = -PI / 2;
    if (axis === "z") g.rotation.x = PI / 2;
    cyl(g, 0.073, 0.014, m.dark);
    cyl(g, 0.055, 0.047, m.steel, [0, 0.03, 0], "y", 6);
    cyl(g, 0.028, 0.002, m.rubber, [0, 0.054, 0], "y", 6);
  }
  function moving(parent, name, pos) {
    const g = group(parent, name, pos);
    dynamic.add(g);
    return g;
  }
  function stage(parent, name, start, end, offset, pos, twist = 0) {
    const g = moving(parent, name, pos);
    stages.push({
      g,
      start,
      end,
      offset: new T.Vector3(...offset),
      pos: g.position.clone(),
      q: g.quaternion.clone(),
      twist,
    });
    return g;
  }
  function clip(p, type = "exterior") {
    p.userData.section = type;
    return p;
  }
  function finalize() {
    const merged = [],
      instances = [];
    function batch(owner, section) {
      owner.updateWorldMatrix(true, true);
      const inv = owner.matrixWorld.clone().invert(),
        lists = new Map();
      function collect(n, mode) {
        mode = n.userData.section ?? mode;
        if (n !== owner && dynamic.has(n)) {
          if (n.isGroup) batch(n, mode);
          return;
        }
        if (n.isMesh) {
          let mat = n.material;
          if (mode) {
            const key = mode + mat.uuid;
            if (!matCopies.has(key)) {
              const v = mat.clone();
              v.clippingPlanes = [sectionPlanes[mode]];
              v.side = T.DoubleSide;
              v.clipShadows = true;
              matCopies.set(key, v);
            }
            mat = matCopies.get(key);
          }
          const list = lists.get(mat) || [];
          list.push([
            n.geometry,
            new T.Matrix4().multiplyMatrices(inv, n.matrixWorld),
          ]);
          lists.set(mat, list);
          n.removeFromParent();
          return;
        }
        [...n.children].forEach((c) => collect(c, mode));
      }
      collect(owner, section);
      for (const [mat, list] of lists) {
        const byGeo = new Map(),
          unique = [];
        for (const entry of list) {
          const matches = byGeo.get(entry[0]) ?? [];
          matches.push(entry);
          byGeo.set(entry[0], matches);
        }
        for (const [geo, items] of byGeo) {
          if (items.length >= 8) {
            const obj = new T.InstancedMesh(geo, mat, items.length);
            items.forEach((entry, i) => obj.setMatrixAt(i, entry[1]));
            obj.castShadow = obj.receiveShadow = true;
            owner.add(obj);
            instances.push(obj);
          } else
            for (const [geom, matrix] of items) {
              const copy = geom.index ? geom.toNonIndexed() : geom.clone();
              unique.push(copy.applyMatrix4(matrix));
            }
          if (!cache.has(geo.uuid) && !Array.from(cache.values()).includes(geo))
            cache.set(geo.uuid, geo);
        }
        if (unique.length) {
          const geo = mergeGeometries(unique);
          unique.forEach((g) => g.dispose());
          merged.push(geo);
          const obj = new T.Mesh(geo, mat);
          obj.castShadow = obj.receiveShadow = true;
          owner.add(obj);
        }
      }
    }
    batch(root);
    return () => {
      instances.forEach((i) => i.dispose());
      new Set([...merged, ...cache.values()]).forEach((g) => g.dispose());
      [...Object.values(m), ...matCopies.values()].forEach((v) => v.dispose());
      texture.dispose();
    };
  }
  return {
    root,
    m,
    geometry,
    mesh,
    cyl,
    box,
    lathe,
    tube,
    extrusion,
    bolt,
    moving,
    stage,
    clip,
    stages,
    sectionPlanes,
    dynamic,
    finalize,
  };
}
export function outline(points) {
  const s = new T.Shape();
  points.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  s.closePath();
  return s;
}
export function deckShape(w, l, holes = []) {
  const r = 0.24,
    s = new T.Shape(),
    x = l / 2,
    z = w / 2;
  s.moveTo(-x + r, -z);
  s.lineTo(x - r, -z);
  s.quadraticCurveTo(x, -z, x, -z + r);
  s.lineTo(x, z - r);
  s.quadraticCurveTo(x, z, x - r, z);
  s.lineTo(-x + r, z);
  s.quadraticCurveTo(-x, z, -x, z - r);
  s.lineTo(-x, -z + r);
  s.quadraticCurveTo(-x, -z, -x + r, -z);
  for (const [cx, cz, rad] of holes) {
    const hole = new T.Path();
    hole.absarc(cx, cz, rad, 0, TAU, true);
    s.holes.push(hole);
  }
  return s;
}
