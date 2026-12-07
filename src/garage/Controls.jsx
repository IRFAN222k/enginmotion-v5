import React from "react";
import {fluids} from "./simulation";
export function EngineControlPanel({readings,throttle,onThrottle,muted,onSound,onStart}){
  return <aside className="console"><div className="console-title">Test bench <span>Simulated</span></div>
    <dl>{[[readings.rpm.toLocaleString(),"Engine speed","rpm"],[readings.boost,"Boost","bar"],[readings.pressure,"Oil pressure","bar"],[readings.temp,"Coolant","°C"]].map(([v,name,unit])=><div key={name}><dt>{name}</dt><dd>{v} <small>{unit}</small></dd></div>)}</dl>
    <label className="throttle"><span>Throttle</span><input aria-label="Throttle" type="range" min="0" max="100" value={throttle} onChange={e=>onThrottle(+e.target.value)}/><output>{throttle}%</output></label>
    <div className="actions"><button className="start" onClick={onStart}>{readings.running?'Stop engine':'Start engine'}</button><button aria-pressed={!muted} onClick={onSound}>Sound {muted?'off':'on'}</button></div></aside>;
}
export function FlowLegend({mode}){
  const items=Object.values(fluids).filter(f=>f.mode===mode);
  return items.length>0&&<div className="legend">{items.map(f=><span key={f.label}><i style={{background:f.color}}/>{f.label}</span>)}</div>;
}
export function GraphicsSettings({quality,setQuality}){return <label className="graphics">Graphics <select value={quality} onChange={e=>setQuality(e.target.value)}><option>low</option><option>medium</option><option>ultra</option></select></label>}
