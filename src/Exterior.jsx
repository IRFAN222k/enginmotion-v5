import React, { useMemo } from "react";
import * as T from "three";
import {
  X,
  red,
  gold,
  steel,
  cast,
  dark,
  rubber,
  Pipe,
  Bolt,
  Ring,
  Axle,
  Cyl,
  Housing,
} from "./Parts";

function Pulley({ y, z, r }) {
  return (
    <group
      name="Accessory pulley"
      position={[3.45, y, z]}
      userData={{ radius: r }}
    >
      <Axle r={r} h={0.17} mat={dark} />
      {[-0.098, 0.098].map((d) => (
        <Axle key={d} pos={[d, 0, 0]} r={r + 0.018} h={0.022} />
      ))}
      <Axle r={0.11} h={0.25} />
      {[0, 1, 2].map((i) => (
        <Bolt
          key={i}
          pos={[
            0.11,
            0.55 * r * Math.cos(i * 2.094),
            0.55 * r * Math.sin(i * 2.094),
          ]}
          rot={[0, 0, -Math.PI / 2]}
        />
      ))}
    </group>
  );
}
function Belt() {
  // External tangent segments wrap each sheave at its pitch radius.
  const geometry = useMemo(() => {
    const pulleys = [
      [0, 0, 0.48],
      [1.25, 0.52, 0.31],
      [2.4, 0, 0.37],
    ];
    const edges = pulleys.map(([y, z, r], i) => {
      const [by, bz, br] = pulleys[(i + 1) % 3],
        dy = by - y,
        dz = bz - z;
      return Math.atan2(dz, dy) + Math.acos((r - br) / Math.hypot(dy, dz));
    });
    const path = new T.Shape(),
      samples = [];
    pulleys.forEach(([y, z, r], i) => {
      const start = edges[(i + 2) % 3],
        end = edges[i];
      let span = end - start;
      while (span > 0) span -= 2 * Math.PI;
      for (let j = 0; j <= 18; j++) {
        const a = start + (span * j) / 18;
        samples.push([
          y + (r + 0.02) * Math.cos(a),
          z + (r + 0.02) * Math.sin(a),
          a,
        ]);
      }
    });
    samples.forEach(([y, z], i) => (i ? path.lineTo(y, z) : path.moveTo(y, z)));
    path.closePath();
    const hole = new T.Path();
    samples
      .slice()
      .reverse()
      .forEach(([y, z, a], i) => {
        const py = y - 0.039 * Math.cos(a),
          pz = z - 0.039 * Math.sin(a);
        i ? hole.lineTo(py, pz) : hole.moveTo(py, pz);
      });
    hole.closePath();
    path.holes.push(hole);
    const g = new T.ExtrudeGeometry(path, {
      depth: 0.145,
      bevelEnabled: false,
    });
    return g
      .rotateZ(Math.PI / 2)
      .rotateY(Math.PI / 2)
      .translate(3.377, 0, 0);
  }, []);
  return <mesh geometry={geometry} material={rubber} />;
}
function Cover() {
  return (
    <group name="Removable exterior">
      <Housing size={[5.69, 0.18, 1.86]} pos={[0, 3, 0]} mat={rubber} />
      <Housing size={[5.7, 0.43, 1.86]} pos={[0, 3.2, 0]} mat={red} r={0.18} />
      {[-0.49, 0.49].map((z) => (
        <group key={z}>
          <Housing
            size={[5.43, 0.22, 0.57]}
            pos={[0, 3.39, z]}
            mat={red}
            r={0.105}
          />
          {[-0.09, 0.09].map((d) => (
            <Housing
              key={d}
              size={[4.68, 0.018, 0.027]}
              pos={[0, 3.503, z + d]}
              mat={steel}
            />
          ))}
        </group>
      ))}
      <Housing size={[3.7, 0.023, 0.065]} pos={[0, 3.432, 0.245]} mat={gold} />
      {X.map((x) => (
        <Housing
          key={x}
          size={[0.53, 0.13, 0.34]}
          pos={[x, 3.455, 0]}
          mat={dark}
        />
      ))}
      <Cyl r={0.203} h={0.115} pos={[-2.42, 3.5, 0]} mat={rubber} n={12} />
      {[-2.6, -1.3, 0, 1.3, 2.6].flatMap((x) =>
        [-0.81, 0.81].map((z) => (
          <Bolt key={x + "," + z} pos={[x, 3.385, z]} />
        )),
      )}
    </group>
  );
}
export function Exterior({ part }) {
  if (part === 0)
    return (
      <>
        <Housing size={[5.63, 0.52, 1.91]} pos={[0, -1.05, 0]} r={0.17} />
        <Housing size={[5.72, 0.098, 1.98]} pos={[0, -0.79, 0]} mat={steel} />
        {Array.from({ length: 12 }, (_, i) => (
          <Housing
            key={i}
            size={[0.07, 0.24, 1.78]}
            pos={[-2.48 + i * 0.45, -1.22, 0]}
          />
        ))}
      </>
    );
  if (part === 3)
    return (
      <>
        <Housing size={[5.6, 2.93, 0.25]} pos={[0, 0.65, -0.85]} />
        <group name="Removable exterior">
          <Housing size={[5.6, 2.93, 0.25]} pos={[0, 0.65, 0.85]} />
          <Housing size={[5.66, 0.105, 1.98]} pos={[0, 2.09, 0]} mat={steel} />
          <Housing size={[5.6, 0.12, 0.13]} pos={[0, -0.48, 0.99]} />
          {X.map((x) => (
            <group key={x}>
              <Cyl
                r={0.17}
                h={0.05}
                pos={[x, 0.48, 0.99]}
                rot={[Math.PI / 2, 0, 0]}
                mat={dark}
              />
              <Cyl
                r={0.136}
                h={0.057}
                pos={[x, 0.48, 1]}
                rot={[Math.PI / 2, 0, 0]}
                mat={cast}
              />
              {[-1, 1].map((sign) => (
                <group
                  key={sign}
                  position={[x + sign * 0.25, -0.06, 0.997]}
                  rotation={[0, 0, -sign * 0.4]}
                >
                  <Housing size={[0.069, 0.83, 0.12]} pos={[0, 0, 0]} />
                </group>
              ))}
            </group>
          ))}
          {[-2.7, 2.7].map((x) => (
            <Housing key={x} size={[0.22, 2.93, 1.75]} pos={[x, 0.65, 0]} />
          ))}
          {X.flatMap((x) =>
            [-0.39, 0.39].map((d) => (
              <Housing
                key={x + d}
                size={[0.086, 1.72, 0.11]}
                pos={[x + d, 0.94, 1]}
              />
            )),
          )}
          {X.map((x) => (
            <Bolt key={x} pos={[x, 0.17, 0.98]} rot={[Math.PI / 2, 0, 0]} />
          ))}
        </group>
      </>
    );
  if (part === 4)
    return (
      <>
        <Housing size={[5.67, 0.86, 0.25]} pos={[0, 2.56, -0.85]} />
        <group name="Removable exterior">
          <Housing size={[5.67, 0.86, 0.25]} pos={[0, 2.56, 0.85]} />
          {[-2.72, 2.72].map((x) => (
            <Housing key={x} size={[0.22, 0.86, 1.75]} pos={[x, 2.56, 0]} />
          ))}
        </group>
        <Housing
          size={[5.32, 0.52, 0.56]}
          pos={[0, 3.26, -1.44]}
          mat={gold}
          r={0.18}
        />
        {X.map((x) => (
          <group key={x}>
            <Pipe
              points={[
                [x, 2.46, -0.81],
                [x, 2.51, -1.26],
                [x, 2.78, -1.55],
                [x, 3.22, -1.44],
              ]}
              r={0.184}
              mat={gold}
            />
            <group name="Removable exterior">
              <Housing
                size={[0.63, 0.4, 0.13]}
                pos={[x, 2.49, 0.97]}
                mat={dark}
              />
              <Pipe
                points={[
                  [x, 2.49, 0.95],
                  [x, 2.53, 1.2],
                  [x + 0.08, 2.19, 1.52],
                  [x * 0.77, 1.31, 1.61],
                  [x * 0.72, 0.91, 1.52],
                ]}
                r={0.158}
              />
              {[-0.25, 0.25].map((d) => (
                <Bolt
                  key={d}
                  pos={[x + d, 2.49, 1.04]}
                  rot={[Math.PI / 2, 0, 0]}
                />
              ))}
            </group>
          </group>
        ))}
        <group name="Removable exterior">
          <Pipe
            points={[
              [-1.52, 0.91, 1.52],
              [0, 0.91, 1.52],
              [1.53, 0.91, 1.52],
              [2.23, 0.75, 1.54],
              [2.57, 0.57, 1.65],
            ]}
            r={0.221}
          />
        </group>
      </>
    );
  return (
    <>
      <Cover />
      <Housing
        size={[0.27, 2.99, 1.33]}
        pos={[3.04, 1.48, 0]}
        mat={red}
        r={0.13}
      />
      <Pulley y={0} z={0} r={0.48} />
      <Pulley y={1.25} z={0.52} r={0.31} />
      <Pulley y={2.4} z={0} r={0.37} />
      <Belt />
      <group position={[3, 1.25, 0.52]}>
        <Axle r={0.36} h={0.53} />
        {Array.from({ length: 14 }, (_, i) => (
          <group key={i} rotation={[(i * Math.PI) / 7, 0, 0]}>
            <Housing size={[0.39, 0.04, 0.1]} pos={[0, 0.353, 0]} mat={dark} />
          </group>
        ))}
      </group>
    </>
  );
}
