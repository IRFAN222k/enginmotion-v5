import * as T from "three";
import {fluids} from "./simulation";
const v=p=>new T.Vector3(...p);
export function fluidCircuit(k){
  const routes=[],materials=new Map(),visuals=new T.Group();visuals.name="Fluid overlays";
  const vec=new T.Vector3();
  function route(parent,kind,points,r,wall,{inner=false,hot=false,cylinder=0}={}){
    const local=new T.CatmullRomCurve3(points.map(v)),family=fluids[kind];
    parent.updateWorldMatrix(true,false);const curve=new T.CatmullRomCurve3(local.points.map(p=>p.clone().applyMatrix4(parent.matrixWorld)));
    if(!inner){
      const key=kind+wall.uuid;
      if(!materials.has(key))materials.set(key,{mat:wall.clone(),mode:family.mode});
      k.mesh(parent,new T.TubeGeometry(local,40,r,16,false),materials.get(key).mat);
    }
    const geo=new T.TubeGeometry(curve,36,r*.74,9,false);
    const guide=new T.Mesh(geo,new T.MeshBasicMaterial({color:family.color,transparent:true,opacity:.12,depthWrite:false,side:T.DoubleSide,toneMapped:false}));
    const n=Math.min(32,Math.max(5,Math.ceil(curve.getLength()*4))),buffer=new Float32Array(n*3),dotGeo=new T.BufferGeometry();
    dotGeo.setAttribute("position",new T.BufferAttribute(buffer,3));
    const dots=new T.Points(dotGeo,new T.PointsMaterial({color:family.color,size:Math.min(.076,r*.75),transparent:true,opacity:.96,depthWrite:false,toneMapped:false}));
    // Overlays are restricted to assembled inspection modes; enclosed passages
    // remain legible even where their surrounding castings occlude the gallery.
    if(inner){guide.material.depthTest=false;dots.material.depthTest=false}
    guide.renderOrder=3;dots.renderOrder=4;dots.frustumCulled=false;
    const assembly=new T.Group();assembly.name=family.label+" passage";assembly.add(guide,dots);visuals.add(assembly);assembly.visible=false;
    routes.push({curve,assembly,guide,dots,n,buffer,kind,hot,cylinder,mode:family.mode});
    return curve;
  }
  let previous="";
  function update(mode,sim,quality){
    if(previous!==mode){
      for(const {mat,mode:family} of materials.values()){const inspecting=mode===family;mat.transparent=inspecting;mat.opacity=inspecting?.17:1;mat.depthWrite=!inspecting;mat.needsUpdate=true}
      previous=mode;
    }
    for(const path of routes){
      const {mode:family,assembly,kind,hot,curve,n,buffer,dots,cylinder}=path;
      if(!(assembly.visible=family===mode))continue;
      if(hot)dots.material.color.set(fluids.coolant.color).lerp(new T.Color(0xffac52),.43*T.MathUtils.smoothstep(sim.temp,72,101));
      const duty=kind==="fuel"?(((sim.angle-cylinder)%(4*Math.PI)+4*Math.PI)%(4*Math.PI)):0;
      dots.visible=sim.running&&(kind!=="fuel"||(duty>2*Math.PI&&duty<2.65*Math.PI));
      if(!dots.visible)continue;
      const fraction=kind==="coolant"?(.17+.83*T.MathUtils.smoothstep(sim.temp,55,88)):1;
      const count=Math.max(3,Math.floor(n*(quality==="low"?.52:1)*(.51+.49*sim.rpm/7500)));
      for(let i=0;i<count;i++){
        const pos=(i/count+sim.flow*fraction/Math.max(.4,curve.getLength()))%1;
        curve.getPointAt(pos,vec);vec.toArray(buffer,i*3);
      }
      dots.geometry.setDrawRange(0,count);dots.geometry.attributes.position.needsUpdate=true;
    }
  }
  return {route,update,dispose(){for(const p of routes){p.guide.geometry.dispose();p.guide.material.dispose();p.dots.geometry.dispose();p.dots.material.dispose()}materials.forEach(({mat})=>mat.dispose())},visuals};
}
