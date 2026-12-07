import * as T from "three";
// Exhaust sprites expand in view space and are emitted along the outlet tangent.
export function ExhaustEffects(parent,origin,direction){
  const g=new T.Group();g.name="Exhaust plume";g.position.fromArray(origin);parent.add(g);
  const axis=new T.Vector3(...direction).normalize(),sprites=[];
  function emitter(flame){
    const count=flame?22:40,geo=new T.BufferGeometry(),seed=Float32Array.from({length:count},(_,i)=>(i+.5)/count);
    geo.setAttribute("position",new T.BufferAttribute(new Float32Array(count*3),3));geo.setAttribute("seed",new T.BufferAttribute(seed,1));
    const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:flame?T.AdditiveBlending:T.NormalBlending,
      uniforms:{time:{value:0},axis:{value:axis},amount:{value:0},pixelScale:{value:250}},
      vertexShader:`attribute float seed;uniform float time,amount,pixelScale;uniform vec3 axis;varying float age;varying float strength;
      void main(){age=fract(seed+time*${flame?"2.8":".63"});float h=fract(sin(seed*183.57)*2758.14);
      vec3 p=axis*age*${flame?"(.38+.78*amount)":"(1.02+.44*amount)"};p.y+=age*age*${flame?".085":".64"};p.z+=sin(age*8.+h*22.)*age*.13;p.y+=(h-.5)*age*.15;
      vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;gl_PointSize=clamp(pixelScale*${flame?"(.021+.058*(1.-age))":"(.08+age*.32)"}/max(1.,-v.z),1.,64.);strength=amount;}`,
      fragmentShader:`varying float age;varying float strength;void main(){vec2 uv=gl_PointCoord*2.-1.;float mask=1.-smoothstep(.04,1.,dot(uv,uv));if(mask<.01)discard;
      vec3 c=${flame?"mix(vec3(.18,.4,1.),vec3(1.,.22,.02),smoothstep(.1,.57,age))":"mix(vec3(.45,.52,.55),vec3(.69,.72,.73),age)"};gl_FragColor=vec4(c,mask*(1.-age)*strength*${flame?"1.0":".20"});}`});
    const pts=new T.Points(geo,mat);pts.frustumCulled=false;g.add(pts);sprites.push(pts);return pts;
  }
  const vapor=emitter(false),flame=emitter(true);
  const shimmer=new T.Mesh(new T.SphereGeometry(.16,12,8),new T.MeshPhysicalMaterial({transmission:1,thickness:.07,roughness:.02,ior:1.08,transparent:true,opacity:.15,depthWrite:false}));
  shimmer.position.copy(axis).multiplyScalar(.33);shimmer.scale.set(2,.76,.9);g.add(shimmer);
  // Keep this emitter outside the static geometry batching pass.
  return {g,update(sim,state){g.visible=sim.running&&!state.reduced;if(!g.visible)return;
    const low=state.quality==="low";vapor.geometry.setDrawRange(0,low?12:40);
    vapor.material.uniforms.time.value=sim.flow;vapor.material.uniforms.amount.value=.22+.63*(1-Math.min(1,(sim.temp-28)/36))+.15*state.throttle;
    flame.visible=sim.burst>0;flame.material.uniforms.amount.value=Math.min(1,sim.burst*9);flame.material.uniforms.time.value=sim.flow;
    shimmer.visible=state.quality==="ultra"&&sim.temp>60;shimmer.rotation.x=sim.flow*2;shimmer.scale.y=.78+.17*Math.sin(sim.flow*17);
  },dispose(){for(const o of [...sprites,shimmer]){o.geometry.dispose();o.material.dispose()}}};
}
