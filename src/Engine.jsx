import {initialState,simulate} from "./garage/simulation";
import React, { memo, useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import {
  EffectComposer,
  SelectiveBloom,
  N8AO,
} from "@react-three/postprocessing";
import * as T from "three";
import { createAssembly } from "./v8/assembly";

function CameraController(camera, size, bounds, parts, state, p, cut, cache, frame, fog) {
  const { center, eye, point } = cache;
  bounds.getCenter(center);
  const auto = !state.manual && !state.reduced;
  const orbit = auto
    ? 0.22 * T.MathUtils.smoothstep(p, 0.1, 0.95) - 0.36 * cut
    : 0;
  const yaw = state.yaw + orbit;
  eye
    .set(
      Math.sin(yaw),
      0.56 + 0.1 * (1 - p) - (state.manual ? 0 : 0.42 * cut),
      Math.cos(yaw),
    )
    .normalize();
  camera.position.copy(center).addScaledVector(eye, 20);
  camera.lookAt(center);
  camera.updateMatrixWorld();
  const a = camera.matrixWorld.elements,
    tan = Math.tan((camera.fov * Math.PI) / 360),
    aspect = size.width / Math.max(1, size.height);
  let distance=1, rear=Infinity;
  for(const part of parts){
    if(part.isEmpty())continue;
    for(let n=0;n<8;n++){
      point.set(n&1?part.max.x:part.min.x,n&2?part.max.y:part.min.y,n&4?part.max.z:part.min.z).sub(center);
      const x=Math.abs(a[0]*point.x+a[1]*point.y+a[2]*point.z);
      const y=Math.abs(a[4]*point.x+a[5]*point.y+a[6]*point.z);
      const depth=point.dot(eye);
      rear=Math.min(rear,depth);
      distance=Math.max(distance,depth+1.04*Math.max(y/(tan*frame.height),x/(tan*aspect*frame.width)));
    }
  }
  distance/=state.zoom;
  camera.position.copy(center).addScaledVector(eye,distance);
  camera.setViewOffset(size.width,size.height,size.width*(.5-frame.cx),size.height*(.5-frame.cy),size.width,size.height);
  // Keep the far side of the room; cut all architectural surfaces in front of
  // the rearmost assembly part. The floor and test platform use separate batches.
  state.sightline.normal.copy(eye).negate();
  state.sightline.constant=center.dot(eye)+rear-.25;
  if(fog){fog.near=distance-rear+.5;fog.far=fog.near+35;}
  if(!state.reduced&&state.telemetry?.impulse>.0001)camera.position.y+=state.telemetry.impulse*Math.sin(state.telemetry.angle*2);
  camera.aspect = aspect;
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
}
export const Engine = memo(function EngineAssembly({ input, onReady, quality, report }) {
  const rig = useMemo(createAssembly, []),
    angle = useRef(0),
    cut = useRef(0),
    explosion = useRef(0);
  const vectors = useMemo(
    () => ({
      center: new T.Vector3(),
      eye: new T.Vector3(),
      point: new T.Vector3(),
    }),
    [],
  );
  const { size, setDpr } = useThree(),
    slow = useRef(0);
  const frame=useRef({cx:.67,cy:.46,width:.58,height:.62});
  useEffect(()=>{
    const screen=document.querySelector(".garage-screen");
    const panels=["header",".description",".console",".camera-tools","footer"].map(q=>screen.querySelector(q));
    function measure(){
      const rect=screen.getBoundingClientRect(),w=rect.width,h=rect.height;
      if(!w||!h)return;
      const [header,description,panel,tools,footer]=panels.map(el=>el.getBoundingClientRect());
      const portrait=matchMedia("(max-width:700px) and (orientation:portrait)").matches;
      const left=portrait?w*.035:Math.max(panel.right,description.right)-rect.left+12;
      const right=w*.97;
      const top=(portrait?description.bottom:header.bottom)-rect.top+8;
      const bottom=Math.min(tools.top,footer.top,portrait?panel.top:Infinity)-rect.top-9;
      frame.current={cx:(left+right)/(2*w),cy:(top+bottom)/(2*h),width:Math.max(.10,(right-left)/w),height:Math.max(.10,(bottom-top)/h)};
      input.current.invalidate?.();
    }
    const observer=new ResizeObserver(measure);
    [screen,...panels].forEach(el=>observer.observe(el));measure();
    return ()=>observer.disconnect();
  },[input]);
  const sim=useRef(null),lastReport=useRef(0),viewProgress=useRef(0);
  if(!sim.current)sim.current=initialState();
  useEffect(()=>{onReady(true);return ()=>rig.dispose()},[rig,onReady]);
  useEffect(()=>{setDpr(Math.min(devicePixelRatio,quality==="ultra"?1.7:quality==="medium"?1.3:1));input.current.invalidate?.()},[quality,input,setDpr]);
  useFrame(({camera,invalidate,scene},dt)=>{
    const state=input.current, data=sim.current, elapsed=Math.min(dt,.12);
    const target=state.mode==="exploded"?0:state.mode==="auto"?state.progress:1;
    viewProgress.current=state.reduced?target:T.MathUtils.damp(viewProgress.current,target,13,elapsed);
    if(Math.abs(viewProgress.current-target)<.0002)viewProgress.current=target;
    const p=viewProgress.current;
    const inspect=["airflow","oil","coolant"].includes(state.mode);
    const desired=state.mode==="auto"?T.MathUtils.smoothstep(p,.95,.98):Number(state.mode==="cutaway"||inspect);
    cut.current=state.reduced?desired:T.MathUtils.damp(cut.current,desired,13,elapsed);
    const armed=p>=.95 && (state.progress>=.95||state.manualStart);
    simulate(data,elapsed,armed&&!state.paused,state.throttle,state.reduced);
    state.telemetry=data;state.audio?.update(data,state.throttle);
    const bounds=rig.assemble(p,cut.current);
    rig.run(data.angle,data.running&&!state.reduced);rig.hardware.update(data,state);
    const vib=state.reduced?0:data.vibration;
    rig.root.position.set(vib*.45*Math.sin(data.angle*4),vib*Math.sin(data.angle*4.03),0);
    rig.root.rotation.z=vib*.35*Math.sin(data.angle*2);
    lastReport.current+=elapsed;
    if(lastReport.current>=.16){lastReport.current=0;report({rpm:Math.round(data.rpm),boost:data.boost.toFixed(2),temp:Math.round(data.temp),pressure:data.pressure.toFixed(1),running:data.running})}
    CameraController(
      camera,
      size,
      bounds,
      rig.currentBounds,
      state,
      p,
      cut.current,
      vectors, frame.current, scene.fog,
    );
    if(data.running||data.rpm>0||data.fan>.005||data.vibration>.0001||Math.abs(cut.current-desired)>.0002||p!==target)invalidate();
    if (data.running && dt > 0.037) {
      if (++slow.current === 18) setDpr(Math.min(devicePixelRatio, 1));
    } else slow.current = 0;
  }, -1);
  return (
    <>
      <primitive object={rig.root} />
      {quality==="ultra"&&size.width>680&&(
        <EffectComposer multisampling={0}>
          <N8AO aoRadius={0.32} intensity={1.1} quality="performance" halfRes />
          <SelectiveBloom
            selection={rig.flames}
            lights={[]}
            intensity={0.5}
            luminanceThreshold={0.9}
            mipmapBlur
            levels={3}
          />
        </EffectComposer>
      )}
    </>
  );
});
