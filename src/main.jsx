import {modes} from "./garage/simulation";
import {GarageEnvironment} from "./garage/GarageEnvironment";
import {EngineControlPanel,FlowLegend,GraphicsSettings} from "./garage/Controls";
import {EngineAudio} from "./garage/audio";
import React, { Component, useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { Canvas, useFrame } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import * as T from "three";
import { ScrollController } from "./ScrollController";
const Engine = React.lazy(() =>
  import("./Engine").then((m) => ({ default: m.Engine })),
);
import "./style.css";

class SceneBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <p role="status">Enable WebGL 2 to view the interactive engine.</p>
    ) : (
      this.props.children
    );
  }
}
function Studio({quality}) {
  return (
    <>
      <Environment resolution={256} frames={1}>
        <Lightformer
          position={[-3, 6, 4]}
          target={[0, 0, 0]}
          scale={[6, 2, 1]}
          intensity={5}
        />
        <Lightformer
          position={[5, 3, -3]}
          target={[0, 0, 0]}
          scale={[2, 5, 1]}
          intensity={4}
          color="#edf5ff"
        />
        <Lightformer
          position={[0, 1, 6]}
          target={[0, 0, 0]}
          scale={[7, 0.75, 1]}
          intensity={2.1}
        />
        <Lightformer
          position={[-4, 0, -5]}
          target={[0, 0, 0]}
          scale={[2, 4, 1]}
          intensity={2.8}
          color="#fff0d9"
        />
      </Environment>
      <hemisphereLight args={["#f3f4f6", "#535057", 0.7]} />
      <directionalLight
        position={[-4, 8, 6]}
        intensity={2.1}
        castShadow={quality!=="low"}
        shadow-mapSize={quality==="ultra"?[1024,1024]:[512,512]}
        shadow-normalBias={0.018}
        shadow-camera-left={-8}
        shadow-camera-right={8}
        shadow-camera-top={8}
        shadow-camera-bottom={-8}
      />
      <directionalLight position={[5, 4, -5]} intensity={1.6} color="#e8eefc" />
    </>
  );
}

function App(){
  const sightline=React.useMemo(()=>new T.Plane(new T.Vector3(0,0,-1),0),[]);
  const input=useRef({sightline,progress:0,yaw:.64,zoom:1,manual:false,paused:false,manualStart:false,mode:"auto",reduced:false,throttle:.12,quality:"medium"});
  const [percent,setPercent]=useState(0),[mode,setMode]=useState("auto"),[quality,qSet]=useState(()=>innerWidth<700?"low":"medium");
  const [muted,setMuted]=useState(true),[ready,setReady]=useState(false),[throttle,setThrottle]=useState(12);
  const [readings,report]=useState({rpm:0,boost:"0.00",pressure:"0.0",temp:28,running:false});
  const drag=useRef(null),audio=useRef(null);
  useEffect(()=>()=>audio.current?.dispose(),[]);
  function change(prop,val){input.current[prop]=val;input.current.invalidate?.()}
  function select(value){change("mode",value);if(value==="auto"||value==="exploded")change("manualStart",false);setMode(value)}
  function camera(amount){if(amount==="reset"){input.current.yaw=.64;input.current.manual=false;change("zoom",1)}else change("zoom",T.MathUtils.clamp(input.current.zoom*amount,.7,1.65))}
  function start(){
    if(input.current.telemetry?.running){change("paused",true);change("manualStart",false)}
    else {if(mode==="exploded"||mode==="auto"&&input.current.progress<.95)select("full");change("manualStart",true);change("paused",false)}
  }
  async function audioToggle(){audio.current??=EngineAudio();await audio.current.enable(muted);input.current.audio=audio.current;setMuted(!muted);input.current.invalidate?.()}
  const stages=[[0,"Exploded assembly"],[10,"Crankcase and crankshaft"],[20,"Pistons and cylinder banks"],[35,"Valvetrain"],[50,"Timing and valve covers"],[60,"Turbochargers and exhaust"],[70,"Charge air and fuel"],[80,"Cooling and accessories"],[90,"Complete engine"],[95,"Ignition"]];
  const stage=stages.filter(([p])=>percent>=p).at(-1)[1];
  const title=mode==="airflow"?"Airflow":mode==="oil"?"Lubrication":mode==="coolant"?"Cooling circuit":mode==="exploded"?"Exploded V8":"Twin turbo V8";
  return <main><section className="garage-screen">
    <div className="world" tabIndex={0} role="region" aria-label="Interactive V8. Drag horizontally or use arrow keys to rotate."
      onPointerDown={e=>{if(!e.isPrimary||e.button!==0)return;drag.current={id:e.pointerId,x:e.clientX};e.currentTarget.setPointerCapture(e.pointerId)}}
      onPointerMove={e=>{if(drag.current?.id!==e.pointerId)return;input.current.manual=true;change("yaw",input.current.yaw-(e.clientX-drag.current.x)*Math.PI*2/e.currentTarget.clientWidth);drag.current.x=e.clientX}}
      onPointerCancel={()=>drag.current=null} onLostPointerCapture={()=>drag.current=null} onPointerUp={()=>drag.current=null}
      onKeyDown={e=>{if(["ArrowLeft","ArrowRight"].includes(e.key)){e.preventDefault();input.current.manual=true;change("yaw",input.current.yaw+(e.key==="ArrowLeft"?-.14:.14))}}}>
      <SceneBoundary><Canvas frameloop="demand" dpr={[1,1.3]} shadows={quality!=="low"} camera={{position:[7,5,12],fov:37,near:.1,far:140}}
      onCreated={({gl,invalidate})=>{gl.localClippingEnabled=true;gl.toneMapping=T.ACESFilmicToneMapping;input.current.invalidate=invalidate}}>
      <Studio quality={quality}/><GarageEnvironment quality={quality} sightline={sightline}/>
      <React.Suspense fallback={null}><Engine input={input} quality={quality} report={report} onReady={setReady}/></React.Suspense>
      </Canvas></SceneBoundary></div>
    <header><div className="brand"><i/>ENGIN<span>MOTION</span></div><small>V5 / GARAGE EDITION</small></header>
    <div className="description"><div className="eyebrow">90&deg; &nbsp;/&nbsp; DOHC 32V</div><h1>{title}</h1>
    <div className="component-label">{mode==="auto"?stage:modes.find(m=>m[0]===mode)[1]+" inspection"}</div><FlowLegend mode={mode}/></div>
    <EngineControlPanel {...{readings,muted,throttle}} onThrottle={v=>{setThrottle(v);change("throttle",v/100)}} onSound={audioToggle} onStart={start}/>
    <div className="camera-tools"><GraphicsSettings quality={quality} setQuality={v=>{change("quality",v);qSet(v)}}/><button aria-label="Zoom out" onClick={()=>camera(1/1.13)}>&minus;</button><button aria-label="Zoom in" onClick={()=>camera(1.13)}>+</button><button onClick={()=>camera("reset")}>Reset view</button></div>
    <footer><nav aria-label="Visualization modes">{modes.map(([value,label])=><button key={value} aria-pressed={value===mode} onClick={()=>select(value)}>{label}</button>)}</nav>
    <div className="progress-meta"><span>{ready?"SCROLL TO ASSEMBLE":"LOADING ENGINE..."}</span><span>{percent}%</span></div><div className="meter"><i style={{width:percent+"%"}}/></div></footer>
  </section><ScrollController input={input} onPercent={setPercent}/></main>
}
createRoot(document.getElementById("root")).render(<App/>);
