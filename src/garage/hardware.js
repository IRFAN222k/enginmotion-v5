import * as T from "three";
import {PI,TAU,X,group,fireDegrees} from "../v8/geometry";
import {fluidCircuit} from "./fluids";
import {ExhaustEffects} from "./plume";

function vane(k,parent,name,r,hub,width,bend,mat,angle){
  const p=[],uv=[],ind=[];const rows=8,cols=4;
  for(let i=0;i<=rows;i++)for(let j=0;j<=cols;j++){
    const t=i/rows,f=j/cols,rad=hub+(r-hub)*t,a=angle+bend*t+(f-.5)*(.34+.26*t);
    p.push(width*((f-.5)*(1-t*.54)+.17*Math.sin(t*PI)),rad*Math.cos(a),rad*Math.sin(a));uv.push(t,f);
    if(i&&j){const n=i*(cols+1)+j;ind.push(n-cols-2,n-1,n,n-cols-2,n,n-cols-1)}
  }
  const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(p,3));g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));g.setIndex(ind);g.computeVertexNormals();
  k.mesh(parent,g,mat).name=name;
}
function volute(k,parent,x,r,mat){
  const verts=[],uv=[],idx=[],N=56,M=16;
  for(let i=0;i<=N;i++)for(let j=0;j<=M;j++){
    const t=i/N,a=t*TAU+.20,b=j*TAU/M,rad=.073+.14*t,major=r+.095*t;
    verts.push(x+rad*Math.sin(b),(major+rad*Math.cos(b))*Math.cos(a),(major+rad*Math.cos(b))*Math.sin(a));uv.push(t,j/M);
    if(i&&j){const n=i*(M+1)+j;idx.push(n-M-2,n-1,n,n-M-2,n,n-M-1)}
  }
  const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(verts,3));g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();k.mesh(parent,g,mat);
}
function Turbocharger(k,s){
  const {m}=k;const p=k.stage(k.root,'Turbocharger '+s,.63,.696,[1.15,.84,s*1.34],[2.58,.12,s*2.12]);
  volute(k,p,-.29,.345,m.heat);volute(k,p,.22,.382,m.cast);
  k.cyl(p,.225,.42,m.dark,[0,0,0],"x");
  k.lathe(p,[[.296,0],[.37,0],[.39,.04],[.37,.19],[.326,.21],[.296,.19],[.296,0]],m.steel,[.29,0,0],"x");
  const rotor=k.moving(p,'Turbo shaft '+s);k.cyl(rotor,.066,.93,m.steel,[0,0,0],"x");
  for(const [x,r,mat] of [[.355,.30,m.steel],[-.30,.26,m.heat]]){
    const imp=group(rotor,"Impeller",[x,0,0]);mat.side=T.DoubleSide;
    for(let j=0;j<12;j++)vane(k,imp,"Swept impeller blade",r,.07,.16,.85,mat,j*TAU/12);
    k.lathe(imp,[[0,-.075],[.091,-.075],[.104,-.02],[.067,.07],[.025,.15],[0,.15]],mat,undefined,"x");
  }
  k.cyl(p,.137,.34,m.gold,[-.12,.61,.23],"x");k.tube(p,[[-.27,.61,.23],[-.40,.58,.23],[-.47,.32,.175]],.023,m.steel);
  for(let j=0;j<6;j++)k.bolt(p,[.34,.403*Math.cos(j*TAU/6),.403*Math.sin(j*TAU/6)],"x",.70);
  return rotor;
}
function radiatorCore(k,g,x,y,w,h){
  const {m}=k;
  for(const z of [-1,1])k.box(g,[.34,h+.13,.18],m.cast,[x,y,z*w/2]);
  for(const d of [-1,1])k.box(g,[.34,.075,w],m.steel,[x,y+d*h/2,0]);
  for(let i=0;i<32;i++)k.box(g,[.235,.025,w-.11],i%4===0?m.steel:m.dark,[x,y-h*.48+i*h*.96/31,0],.006);
  for(let i=0;i<23;i++)k.box(g,[.025,h,.017],m.cast,[x+.119,y,-w*.46+i*w*.92/22],.004);
}
function CoolingFan(k,g){
  k.lathe(g,[[.82,-.12],[.91,-.12],[.94,-.07],[.93,.16],[.86,.16],[.82,.10],[.82,-.12]],k.m.rubber,[4.19,.26,0],"x");
  const fan=k.moving(g,"Nine-blade radiator fan",[4.23,.26,0]);k.cyl(fan,.19,.16,k.m.dark,undefined,"x");
  for(let j=0;j<9;j++)vane(k,fan,"Cooling fan blade",.80,.13,.19,.47,k.m.rubber,j*TAU/9);
  for(let j=0;j<3;j++){const a=j*TAU/3;k.tube(g,[[4.36,.26,0],[4.40,.26+.52*Math.cos(a),.52*Math.sin(a)],[4.27,.26+.88*Math.cos(a+.2),.88*Math.sin(a+.2)]],.033,k.m.cast)}
  k.cyl(g,.153,.18,k.m.cast,[4.42,.26,0],"x");
  const blur=new T.Mesh(new T.RingGeometry(.26,.78,48),new T.MeshBasicMaterial({color:0x73797c,transparent:true,opacity:0,depthWrite:false,side:T.DoubleSide}));
  blur.position.set(4.235,.26,0);blur.rotation.y=PI/2;g.add(blur);k.dynamic.add(blur);
  return {fan,blur};
}
function Radiator(k){
  const g=k.stage(k.root,"Radiator and shroud",.803,.866,[2.3,.4,0]);
  radiatorCore(k,g,3.96,.26,2.43,1.86);
  return CoolingFan(k,g);
}
function TurboPlumbing(k,system,s,circuit){
  const {m}=k,r=(kind,pts,rad,mat,opts)=>circuit.route(system,kind,pts,rad,mat,opts);
  const inlet=[3.07,.12,2.12*s],filter=[3.60,.50,2.64*s];
  const filterGroup=group(system,"Pleated air filter "+s,filter);
  k.lathe(filterGroup,[[.115,-.25],[.22,-.22],[.31,.21],[.31,.24],[.16,.24]],m.candy,undefined,"x");
  for(let i=0;i<22;i++){const a=i*TAU/22;k.tube(filterGroup,[[-.19,.22*Math.cos(a),.22*Math.sin(a)],[.20,.31*Math.cos(a),.31*Math.sin(a)]],.013,m.dark)}
  k.cyl(filterGroup,.307,.03,m.dark,[.23,0,0],"x");
  r("air",[filter,[3.4,.41,s*2.51],[3.28,.16,s*2.2],inlet,[2.93,.12,s*2.12]],.148,m.rubber);
  const charge=[2.80,.61,s*2.18],inTank=[3.9,-.68,s*1.24],outTank=[3.93,-.22,s*.97];
  r("boost",[charge,[2.87,.81,s*2.42],[3.56,.75,s*2.33],[3.84,-.23,s*1.68],inTank],.146,m.steel);
  r("boost",[inTank,[3.91,-.63,s*.28],[3.93,-.46,s*.2],outTank],.078,m.cast,{inner:true});
  const throttle=[2.17,2.98,s*.50];
  r("boost",[outTank,[4.15,.68,s*1.48],[3.74,2.25,s*1.59],[2.83,2.98,s*.67],throttle],.158,m.steel);
  k.cyl(system,.19,.22,m.cast,throttle,'x');
  k.cyl(system,.083,.22,m.gold,[2.87,1.01,s*2.42]);k.box(system,[.17,.10,.18],m.dark,[2.87,1.15,s*2.42]);
  // A shared charge plenum caps each bank of velocity stacks.
  k.box(system,[4.69,.34,.72],m.gold,[0,3.29,s*.47],.14);
  for(const x of X){
    const xx=x+s*.135;
    r("boost",[throttle,[1.9,3.26,s*.47],[xx,3.28,s*.47],[xx,3.14,s*.46],[xx,2.50,s*.42],[xx,2.23,s*.58],[xx,1.96,s*1.15],[xx,1.42,s*1.40]],.079,m.cast,{inner:true});
  }
  for(const pos of [inlet,inTank,outTank,throttle])k.lathe(system,[[.15,-.022],[.174,-.022],[.174,.022],[.15,.022]],m.steel,pos,'x');
}
function OilFlowSimulation(k,p,c,s){
  const r=(points,rad,internal=false)=>c.route(p,'oil',points,rad,k.m.rubber,{inner:internal});
  const sump=[0,-.84,0],pump=[2.56,-.29,0],filter=[2.63,-.39,-.61],cooler=[3.65,-.92,-1.52],gallery=[2.3,-.08,s*.46];
  r([sump,[1.6,-.72,.26],pump,filter],.052,true);
  r([filter,[2.9,-.61,-1.15],cooler,[3.17,-.70,s*.74],gallery],.055);
  for(const x of X){
    r([gallery,[x,-.09,s*.46],[x,.02,0],[x,.26,s*.12],[x,.13,s*.48],[x,1.16,s*1.25],[x,1.88,s*1.88]],.037,true);
  }
  const turbo=[2.58,.12,s*2.12];
  r([[1.8,1.88,s*1.88],[2.15,1.67,s*1.98],[2.43,.85,s*2.10],turbo],.042);
  r([turbo,[2.44,-.20,s*2.02],[1.67,-.50,s*.88],sump],.052);
}
function CoolantSimulation(k,p,c,s){
  const pump=[2.73,1.39,-.15],out=[2.15,1.62,s*.85],upper=[3.96,1.13,s*1.20],lower=[3.96,-.62,s*1.20];
  c.route(p,'coolant',[pump,[1.8,.85,s*.74],[-1.96,1.0,s*1.12],[-1.96,1.57,s*1.38],[1.3,1.54,s*1.4],out],.088,k.m.cast,{inner:true});
  c.route(p,'coolant',[out,[2.57,1.78,s*1.22],[3.30,1.65,s*1.47],upper],.105,k.m.rubber,{hot:true});
  c.route(p,'coolant',[upper,[3.96,.9,s*.22],[3.96,.31,-s*.86],[3.96,-.30,s*.76],lower],.078,k.m.cast,{inner:true});
  c.route(p,'coolant',[lower,[3.31,-.35,s*1.25],[2.85,.47,s*.83],pump],.106,k.m.rubber);
}
export function TwinTurboSystem(k,circuit){
  const {m}=k,rotors=[],plumes=[];
  const turboParts=k.stage(k.root,'Exhaust collectors and outlets',.632,.7,[.88,.30,1.65]);
  const charge=k.stage(k.root,'Charge plumbing and throttle bodies',.717,.792,[.55,1.39,0]);
  const service=k.stage(k.root,'Oil and coolant circuits',.817,.89,[.51,1.13,-.65]);
  radiatorCore(k,charge,3.91,-.46,2.5,.47);
  k.cyl(service,.18,.43,m.dark,[2.63,-.39,-.61]);k.cyl(service,.20,.045,m.steel,[2.63,-.16,-.61]);
  for(let i=0;i<8;i++)k.box(service,[.40,.018,.52],m.cast,[3.65,-.96+i*.029,-1.52]);
  k.box(service,[.50,.61,.43],m.cast,[-2.49,.74,-1.35]);k.cyl(service,.113,.08,m.rubber,[-2.49,1.09,-1.35]);
  circuit.route(service,'coolant',[[-2.49,.74,-1.35],[-2.29,.63,-1.25],[-1.96,1,-1.12]],.049,m.rubber);
  for(const s of [-1,1]){
    rotors.push(Turbocharger(k,s));TurboPlumbing(k,charge,s,circuit);OilFlowSimulation(k,service,circuit,s);CoolantSimulation(k,service,circuit,s);
    // Convert the existing collector's bank-local endpoint to engine coordinates.
    const end=[2.47+s*.135,(.54-1.65)*Math.SQRT1_2,s*(.54+1.65)*Math.SQRT1_2],tur=[2.29,.12,s*2.12];
    circuit.route(turboParts,'exhaust',[end,[2.66,-.66,s*1.71],[2.41,-.27,s*2.12],tur],.175,m.heat);
    const tip=[3.47,-.22,s*2.92],pre=[3.17,-.22,s*2.85];
    circuit.route(turboParts,'exhaust',[tur,[2.13,.23,s*2.54],[2.35,-.10,s*2.72],pre,tip],.169,m.steel);
    plumes.push(ExhaustEffects(k.root,tip,[1,0,s*.23]));
    X.forEach((x,i)=>{
      const xx=x+s*.135,idx=fireDegrees[s===1?1:0][i]*Math.PI/180;
      circuit.route(charge,'fuel',[[xx,2.39,s*.94],[xx,2.26,s*.94],[xx,2.02,s*1.13],[xx,1.43,s*1.40]],.042,m.dark,{inner:true,cylinder:idx});
    });
    k.tube(service,[[-2.08,2.24,s*.75],[-2.44,1.75,s*1.39],[-2.55,.52,s*1.13],[-2.19,-.21,s*.80]],.045,m.rubber);
    for(const x of [-1.90,1.90]){k.box(service,[.43,.22,.55],m.dark,[x,-1.20,s*.73]);k.bolt(service,[x,-1.08,s*.9]);}
  }
  const {fan,blur}=Radiator(k);
  for(const plume of plumes){plume.g.visible=false;plume.g.traverse(n=>{if(n.isMesh)k.dynamic.add(n)})}
  return {update(sim,state){rotors.forEach(n=>n.rotation.x=sim.turboAngle);fan.rotation.x=sim.fanAngle;blur.material.opacity=state.quality==='low'?0:.10*sim.fan;plumes.forEach(p=>p.update(sim,state));circuit.update(state.mode,sim,state.quality)},
    dispose(){blur.geometry.dispose();blur.material.dispose();plumes.forEach(p=>p.dispose());circuit.dispose()}};
}
