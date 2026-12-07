import React, { useMemo } from "react";
import * as T from "three";
import { RoundedBox } from "@react-three/drei";

function finish(color, metalness, roughness) {
  return new T.MeshStandardMaterial({ color, metalness, roughness });
}
export const steel = finish("#BAC2C9", 0.95, 0.23),
  cast = finish("#929696", 0.78, 0.48);
export const dark = finish("#30343a", 0.85, 0.33),
  rubber = finish("#19191b", 0.02, 0.79);
export const gold = finish("#C99A43", 0.86, 0.24),
  ceramic = finish("#eee9d9", 0.04, 0.22);
export const red = new T.MeshPhysicalMaterial({
  color: "#B70C20",
  metalness: 0.49,
  roughness: 0.24,
  clearcoat: 1,
  clearcoatRoughness: 0.12,
});
const grain = new Uint8Array(128 * 128 * 4);
for (let y = 0; y < 128; y++)
  for (let x = 0; x < 128; x++) {
    const value =
      190 +
      23 * Math.sin(y * 2.7 + x * 0.025) +
      18 * Math.sin(x * 31.7 + y * 13.3);
    grain.set([value, value, value, 255], 4 * (y * 128 + x));
  }
const texture = new T.DataTexture(grain, 128, 128);
texture.wrapS = texture.wrapT = T.RepeatWrapping;
texture.magFilter = T.LinearFilter;
texture.generateMipmaps = true;
texture.minFilter = T.LinearMipmapLinearFilter;
texture.needsUpdate = true;
cast.bumpMap = texture;
cast.bumpScale = 0.0018;
steel.roughnessMap = texture;

export function Cyl({
  r = 0.2,
  r2 = r,
  h = 0.2,
  pos,
  rot,
  mat = steel,
  n = 48,
}) {
  return (
    <mesh position={pos} rotation={rot} material={mat}>
      <cylinderGeometry args={[r, r2, h, n]} />
    </mesh>
  );
}
export function Axle({ r, h, pos, mat = steel, n }) {
  return <Cyl {...{ r, h, pos, mat, n }} rot={[0, 0, Math.PI / 2]} />;
}
export function Ring({
  r,
  t = 0.04,
  pos,
  rot = [Math.PI / 2, 0, 0],
  mat = dark,
}) {
  return (
    <mesh position={pos} rotation={rot} material={mat}>
      <torusGeometry args={[r, t, t < 0.02 ? 6 : 10, t < 0.02 ? 32 : 64]} />
    </mesh>
  );
}
export function Shell({ r, inner, h, pos, mat = cast, arc = Math.PI }) {
  const geometry = useMemo(() => {
    const profile = new T.Shape();
    profile.absarc(0, 0, r, 0, arc, false);
    profile.lineTo(inner * Math.cos(arc), inner * Math.sin(arc));
    profile.absarc(0, 0, inner, arc, 0, true);
    profile.closePath();
    const g = new T.ExtrudeGeometry(profile, {
      depth: h,
      bevelThickness: 0.009,
      bevelSize: 0.009,
      bevelSegments: 2,
      curveSegments: 32,
    });
    return g.rotateX(-Math.PI / 2).translate(0, -h / 2, 0);
  }, [r, inner, h, arc]);
  return <mesh position={pos} geometry={geometry} material={mat} />;
}
export function Bolt({ pos, rot }) {
  return (
    <group position={pos} rotation={rot}>
      <Cyl r={0.085} h={0.016} mat={dark} />
      <Cyl r={0.067} h={0.067} pos={[0, 0.04, 0]} n={6} />
      <Cyl r={0.032} h={0.002} pos={[0, 0.074, 0]} n={6} mat={rubber} />
    </group>
  );
}
export function Housing({ size, pos, mat = cast, r = 0.08 }) {
  return (
    <RoundedBox
      args={size}
      radius={Math.min(r, Math.min(...size) * 0.46)}
      smoothness={3}
      bevelSegments={2}
      position={pos}
      material={mat}
    />
  );
}
export function Box(props) {
  return <Housing {...props} r={0.018} />;
}
export function Pipe({ points, r = 0.12, mat = steel }) {
  const geometry = useMemo(
    () =>
      new T.TubeGeometry(
        new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p))),
        44,
        r,
        24,
        false,
      ),
    [points, r],
  );
  return <mesh geometry={geometry} material={mat} />;
}
export function Gear({ r = 0.48, x = 0, y = 0, z = 0, teeth = 32 }) {
  return (
    <group position={[x, y, z]}>
      <Axle r={r * 0.95} h={0.16} mat={dark} />
      <Axle r={r * 0.46} h={0.22} />
      {Array.from({ length: teeth }, (_, i) => {
        const a = (i * Math.PI * 2) / teeth;
        return (
          <mesh
            key={i}
            position={[0, r * Math.cos(a), r * Math.sin(a)]}
            rotation={[a, 0, 0]}
            material={steel}
          >
            <boxGeometry args={[0.16, 0.072, 0.068]} />
          </mesh>
        );
      })}
    </group>
  );
}
export const X = [-1.95, -0.65, 0.65, 1.95],
  phase = [0, Math.PI, Math.PI, 0],
  fire = [0, 3 * Math.PI, Math.PI, 2 * Math.PI];
