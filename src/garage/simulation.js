import * as T from "three";
export const fluids={
  air:{label:"Intake air",color:"#00BFFF",mode:"airflow"},
  boost:{label:"Turbo boost",color:"#53E5FF",mode:"airflow"},
  exhaust:{label:"Exhaust gas",color:"#FF5700",mode:"airflow"},
  oil:{label:"Engine oil",color:"#DDA520",mode:"oil"},
  coolant:{label:"Coolant",color:"#00D6B4",mode:"coolant"},
  fuel:{label:"Fuel injection",color:"#FFDA45",mode:"airflow"}
};
export const modes=[["auto","Auto"],["full","Exterior"],["cutaway","Cutaway"],["exploded","Exploded"],["airflow","Airflow"],["oil","Oil flow"],["coolant","Coolant"]];
export function initialState(){return {rpm:0,boost:0,temp:28,pressure:0,spool:0,fan:0,angle:0,turboAngle:0,fanAngle:0,flow:0,burst:0,ignition:0,impulse:0,running:false,lastThrottle:0,vibration:0}}
export function simulate(sim,dt,requested,throttle,reduced){
  const ignition=requested&&!sim.running;
  const delta=throttle-sim.lastThrottle;
  const target=requested?850+6650*throttle:0;
  sim.rpm=T.MathUtils.damp(sim.rpm,target,target>sim.rpm?1.8:2.4,dt);
  if(!requested&&sim.rpm<5)sim.rpm=0;
  sim.spool=T.MathUtils.damp(sim.spool,requested?.08+.92*throttle*(sim.rpm/7500):0,requested?1.35:.95,dt);
  sim.boost=Math.max(0,(sim.spool-.08)*2.15);
  sim.temp=T.MathUtils.damp(sim.temp,requested?82+22*throttle:28,requested?.055:.035,dt);
  sim.fan=T.MathUtils.damp(sim.fan,requested?.12+.88*T.MathUtils.smoothstep(sim.temp,69,97):0,1.8,dt);
  sim.pressure=T.MathUtils.damp(sim.pressure,requested?1.1+3.9*sim.rpm/7500:0,2,dt);
  if(requested&&((delta>.17&&throttle>.52)||(delta<-.19&&sim.spool>.24)))sim.burst=delta>0?.17:.23;
  sim.ignition=ignition?.8:Math.max(0,sim.ignition-dt);sim.burst=Math.max(0,sim.burst-dt);
  sim.impulse=ignition?.022:requested&&delta>.23?.016:sim.impulse*Math.exp(-8*dt);
  sim.vibration=T.MathUtils.damp(sim.vibration,requested?.002+.005*throttle:0,8,dt);
  if(!reduced){
    if(sim.rpm>0)sim.angle+=dt*2*Math.PI*(8+sim.rpm/440)*Math.min(1,sim.rpm/850)/6;
    sim.turboAngle+=dt*sim.spool*70;sim.fanAngle+=dt*sim.fan*22;
    if(requested)sim.flow+=dt*(.34+sim.rpm/3700);
  }
  sim.running=requested;sim.lastThrottle=throttle;
}
