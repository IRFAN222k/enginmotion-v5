# ENGINMOTION V5 — Twin Turbo Garage Edition

From this folder run `npm ci` and `npm run dev`. Open the Vite URL in a WebGL 2 browser.

Scroll in **Auto** to assemble the V8 and start it at ignition. **Exterior**, **Cutaway**, **Exploded**, **Airflow**, **Oil flow** and **Coolant** override the scroll presentation. Select **Auto** to return to it. Drag horizontally or use the focused viewer's arrow keys to orbit. Vertical swipes scroll on touchscreens. The garage cuts away between the lens and the assembly as the camera moves. The camera frames the parts within the area available around the dashboard.

Use **Start engine** to run the assembled engine before reaching the last scroll stage. Throttle drives illustrative 850–7500 RPM, turbo boost, oil pressure, coolant temperature, fan speed, fuel pulses and exhaust effects. The crankshaft runs at a slower display speed so the four-stroke cycle is readable. Fluid routes are explanatory schematics in 3D. Audio is synthesized locally and starts muted.

| Visualization | Color |
| --- | --- |
| Intake air | `#00BFFF` |
| Compressed intake air | `#53E5FF` |
| Exhaust gas | `#FF5700` |
| Engine oil | `#DDA520` |
| Coolant | `#00D6B4` |
| Fuel injection | `#FFDA45` |

The existing V8 mechanism is in `src/v8`. Garage geometry, turbo and cooling hardware, routed flows, telemetry, controls and audio are in `src/garage`. All engine parts, textures and effects are generated locally. Low graphics reduces particle density and shadows. Ultra adds floor reflections, hot exhaust refraction and desktop postprocessing. Reduced motion suppresses continuous mechanical rotation, scrolling interpolation and exhaust animation.
