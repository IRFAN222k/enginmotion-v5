import * as T from "three";
import { kit, group, X, A, PI, TAU, throws } from "./geometry";
import {
  EngineBlock,
  Crankshaft,
  PistonAssembly,
  CylinderBank,
  CylinderHead,
  ValveTrain,
  Camshafts,
  Covers,
} from "./mechanics";
import {
  ExhaustHeaders,
  IntakeManifold,
  TimingSystem,
  AccessoryDrive,
} from "./systems";

import {fluidCircuit} from "../garage/fluids";
import {TwinTurboSystem} from "../garage/hardware";

function CombustionEffects(k, bank, c) {
  const mat = new T.MeshBasicMaterial({
    color: new T.Color("#ff6b00").multiplyScalar(3),
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    blending: T.AdditiveBlending,
  });
  const light = k.mesh(
    bank,
    k.geometry("chamber", () => new T.SphereGeometry(0.401, 24, 12)),
    mat,
    [c.x, 1.9, 0],
  );
  light.name = "Combustion " + c.idx;
  k.dynamic.add(light);
  const dots = new T.BufferGeometry(),
    positions = new Float32Array(18);
  dots.setAttribute("position", new T.BufferAttribute(positions, 3));
  const gas = new T.Points(
    dots,
    new T.PointsMaterial({
      color: "#4d9ddd",
      size: 0.036,
      transparent: true,
      opacity: 0.54,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  );
  gas.position.x = c.x;
  gas.frustumCulled = false;
  bank.add(gas);
  return {
    light,
    update(cycle, top, active) {
      const gap = Math.max(0.015, 1.995 - top - 0.283);
      light.position.y = top + 0.283 + gap / 2;
      light.scale.y = gap / 0.802;
      light.visible = active && cycle < 0.8;
      mat.opacity = 0.74 * Math.max(0, 1 - cycle / 0.8);
      const intake = cycle >= 2 * PI && cycle < 3 * PI,
        exhaust = cycle >= PI && cycle < 2 * PI;
      gas.visible = active && (intake || exhaust);
      if (gas.visible) {
        gas.material.color.setHex(intake ? 0x00bfff : 0xff5700);
        for (let j = 0; j < 6; j++) {
          const f = (cycle / PI + j / 6) % 1,
            t = intake ? f : 1 - f;
          positions[j * 3] = 0.1 * Math.cos(j * 2.4 + t * 2);
          positions[j * 3 + 1] = 2.12 - t * 0.37;
          positions[j * 3 + 2] = 0.28 * c.s * (intake ? -1 : 1) * (1 - t);
        }
        dots.attributes.position.needsUpdate = true;
      }
    },
    dispose() {
      mat.dispose();
      dots.dispose();
      gas.material.dispose();
    },
  };
}
export function createAssembly() {
  const k = kit();const circuit=fluidCircuit(k);
  EngineBlock(k);
  const crank = Crankshaft(k),
    cylinders = [],
    cams = [];
  for (const s of [-1, 1]) {
    const bank = group(k.root, "Bank " + (s === 1 ? "A" : "B"), [
      s * 0.135,
      0,
      0,
    ]);
    bank.rotation.x = s * A;
    const bankCylinders = X.map((_, i) => PistonAssembly(k, bank, s, i));
    CylinderBank(k, bank, s);
    const head = CylinderHead(k, bank, s);
    for (const c of bankCylinders) {
      c.valves = ValveTrain(k, head, bank, s, c);
      c.effects = CombustionEffects(k, bank, c);
      cylinders.push(c);
    }
    cams.push(...Camshafts(k, bank, s, bankCylinders));
    Covers(k, bank, s);
    ExhaustHeaders(k, bank, s,circuit);
  }
  IntakeManifold(k);
  const timing = TimingSystem(k),
    drive = AccessoryDrive(k);
  // Retain the original V8 subassembly staggering inside the garage storyboard.
  const windows=[
    [/oil pan|Split crankcase|Oil pump|Main bearings|Rotating assembly|Flywheel/i,.10,.20,0,.25],
    [/Rod assembly|Piston assembly|Cylinder bank/i,.20,.35,.25,.50],
    [/Cylinder head|Camshaft carriers/i,.35,.50,.50,.69],
    [/Timing chains|valve cover/i,.50,.60,.64,.80],
    [/Exhaust headers/i,.60,.65,.61,.70],
    [/Intake manifold|Gold intake trumpet/i,.70,.79,.75,.90],
    [/Accessory drive/i,.80,.89,.85,.935]
  ];
  for(const stage of k.stages){
    const window=windows.find(([re])=>re.test(stage.g.name));
    if(window){const [,a,b,lo,hi]=window;const map=v=>a+(b-a)*T.MathUtils.clamp((v-lo)/(hi-lo),0,1);stage.start=map(stage.start);stage.end=Math.max(stage.start+.012,map(stage.end))}
    if(stage.g.name==="Ribbed oil pan")stage.offset.set(-1.13,.37,1.12);
  }
  const hardware=TwinTurboSystem(k,circuit);
  const dispose = k.finalize();
  k.root.add(circuit.visuals);
  EngineRunning(0, false);
  k.root.updateMatrixWorld(true);
  const bounds = k.stages.map(({ g }) => new T.Box3().setFromObject(g));
  const vectors = k.stages.map(({ g, offset }) =>
    offset
      .clone()
      .applyQuaternion(g.parent.getWorldQuaternion(new T.Quaternion())),
  );
  const box = new T.Box3(),
    currentBounds = bounds.map((b) => b.clone());
  function assemble(p, cut) {
    box.makeEmpty();
    k.stages.forEach(({ g, start, end, offset, pos }, i) => {
      const t = 1 - T.MathUtils.smoothstep(p, start, end);
      g.position.copy(pos).addScaledVector(offset, t);
      const scratch = currentBounds[i];
      scratch.copy(bounds[i]);
      scratch.min.addScaledVector(vectors[i], t);
      scratch.max.addScaledVector(vectors[i], t);
      box.union(scratch);
    });
    k.sectionPlanes.shell.constant = T.MathUtils.lerp(8, -0.015, cut);
    k.sectionPlanes.exterior.constant = T.MathUtils.lerp(8, -0.35, cut);
    return box;
  }
  function EngineRunning(a, active) {
    crank.shaft.rotation.x = crank.fly.rotation.x = a;
    cams.forEach((g) => (g.rotation.x = a / 2));
    [...timing.rotors, ...drive.rotors].forEach(
      ({ node, ratio }) => (node.rotation.x = ratio * a),
    );
    timing.tracks.forEach((t) => t.update(0.123 * a));
    drive.tracks.forEach((t) => t.update(0.39 * a));
    for (const c of cylinders) {
      // Transform the common crankpin into the cylinder's tilted bank coordinates.
      const phi = a + throws[c.i] - c.s * A,
        z = 0.28 * Math.sin(phi),
        y = 0.28 * Math.cos(phi),
        rise = Math.sqrt(1.33 ** 2 - z * z),
        top = y + rise;
      c.rod.position.set(c.x, y, z);
      c.rod.rotation.x = -Math.atan2(z, rise);
      c.piston.position.y = top;
      const cycle = (((a - c.fire) % (2 * TAU)) + 2 * TAU) % (2 * TAU);
      for (const { stem, spring, intake } of c.valves) {
        const t = cycle - (intake ? TAU : PI),
          lift = t >= 0 && t <= PI ? 0.093 * Math.sin(t) ** 2 : 0;
        stem.position.y = -lift;
        spring.scale.y = 1 - lift / 0.28;
      }
      c.effects.update(cycle, top, active);
    }
    k.root.rotation.z = active ? 0.0008 * Math.sin(4 * a) : 0;
  }
  return {
    root: k.root,
    currentBounds,
    assemble,
    run: EngineRunning,
    hardware,
    flames: cylinders.map((c) => c.effects.light),
    dispose() {
      hardware.dispose();
      cylinders.forEach((c) => c.effects.dispose());
      [...timing.tracks, ...drive.tracks].forEach((t) => t.dispose());
      dispose();
    },
  };
}
