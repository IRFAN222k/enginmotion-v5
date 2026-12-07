import React,{useEffect,useMemo} from 'react';
import * as T from 'three';
import {MeshReflectorMaterial} from '@react-three/drei';

function garageGeometry(sightline){
  const root=new T.Group(),unit=new T.BoxGeometry(),tube=new T.CylinderGeometry(1,1,1,20);
  const make=(color,metalness=.35,roughness=.60)=>new T.MeshStandardMaterial({color,metalness,roughness});
  const concrete=make('#48515b',.09,.88),steel=make('#313c47',.67,.48),metal=make('#81929c',.81,.38),dark=make('#1b232b'),red=make('#60332e'),yellow=make('#b38745');
  const led=new T.MeshBasicMaterial({color:0xcce9ff,toneMapped:false});
  const batches=new Map(),dummy=new T.Object3D();
  let architecture=true;
  function add(mat,pos,scale,rot=[0,0,0],geometry=unit){
    dummy.position.fromArray(pos);dummy.scale.fromArray(scale);dummy.rotation.set(...rot);dummy.updateMatrix();
    const key=mat.uuid+geometry.uuid+architecture;if(!batches.has(key))batches.set(key,{mat,geometry,architecture,transforms:[]});batches.get(key).transforms.push(dummy.matrix.clone());
  }
  for(const z of [-15,15]){
    add(concrete,[0,2.7,z],[36,11,.4]);
    for(let x=-15;x<=15;x+=6){
      add(steel,[x,6.6,z*.79],[.34,.52,29]);
      add(concrete,[x,2.5,z*.87],[.76,10.5,.87]);add(yellow,[x,-1.22,z*.87],[.78,.16,.89]);
      add(dark,[x,4.8,z*.69],[3.7,.19,.35]);add(led,[x,4.69,z*.69],[3.48,.045,.23]);
      add(steel,[x,1.49,z*.95],[5.04,.32,1.0]);add(dark,[x,.56,z*.95],[4.9,1.58,.89]);add(metal,[x,1.28,z*.91],[4.4,.045,.055]);
    }
    for(const h of [3.6,3.83])add(metal,[0,h,z*.976],[.052,30,.052],[0,0,Math.PI/2],tube);
    add(metal,[0,5.50,z*.60],[.37,34,.37],[0,0,Math.PI/2],tube);
    for(let x=-15;x<16;x+=2.3)add(steel,[x,5.50,z*.60],[.389,.080,.389],[0,0,Math.PI/2],tube);
  }
  for(const x of [-17,17]){
    add(concrete,[x,2.7,0],[.4,11,30]);add(dark,[x*.98,.32,0],[.2,6.04,8.1]);
    for(let y=-2.58;y<3.24;y+=.23)add(steel,[x*.966,y,0],[.16,.206,7.9]);
    for(let z=-8;z<=8;z+=4){add(red,[x*.86,-1.44,z],[1.1,2.27,2.94]);for(let i=0;i<5;i++)add(metal,[x*.823,-2.2+i*.38,z],[.045,.038,2.30])}
  }
  add(concrete,[0,7.45,0],[36,.35,32]);
  architecture=false;
  // Raised test stand, rubber mounts, drainage grates and floor markings.
  add(dark,[0,-1.56,0],[9.4,.46,6.75]);add(steel,[0,-1.337,0],[9.46,.055,6.8]);
  for(const x of [-4.47,4.47]){add(yellow,[x,-1.304,0],[.056,.008,6.34]);for(const z of [-2.88,2.88])add(steel,[x,-2.17,z],[.32,1.06,.32])}
  for(const z of [-4.65,4.65]){
    add(dark,[0,-2.707,z],[18,.06,.32]);for(let i=-44;i<=44;i++)add(steel,[i*.2,-2.668,z],[.047,.025,.30]);
  }
  const clippedMaterials=new Map();
  for(const {mat,geometry,architecture,transforms} of batches.values()){
    let material=mat;
    if(architecture){
      if(!clippedMaterials.has(mat)){
        const copy=mat.clone();
        copy.clippingPlanes=[sightline];
        clippedMaterials.set(mat,copy);
      }
      material=clippedMaterials.get(mat);
    }
    const mesh=new T.InstancedMesh(geometry,material,transforms.length);
    transforms.forEach((matrix,i)=>mesh.setMatrixAt(i,matrix));
    mesh.receiveShadow=true;
    root.add(mesh);
  }
  return {root,dispose(){root.children.forEach(x=>x.dispose());unit.dispose();tube.dispose();[concrete,steel,metal,dark,red,yellow,led,...clippedMaterials.values()].forEach(m=>m.dispose())}};
}
export function GarageEnvironment({quality,sightline}){
  const garage=useMemo(()=>garageGeometry(sightline),[sightline]);useEffect(()=>()=>garage.dispose(),[garage]);
  return <><color attach="background" args={['#18212b']}/><fog attach="fog" args={['#202a34',16,55]}/>
    <primitive object={garage.root}/>
    <mesh rotation={[-Math.PI/2,0,0]} position={[0,-2.74,0]} receiveShadow><planeGeometry args={[40,36]}/>
    {quality==='ultra'?<MeshReflectorMaterial resolution={256} blur={[128,40]} mixBlur={.8} mixStrength={.8} mirror={.32} roughness={.36} metalness={.43} color="#34404a"/>:<meshStandardMaterial color="#34404a" roughness={.32} metalness={.45}/>}</mesh>
    <pointLight position={[-4,4,-5]} color="#e3efff" intensity={32} distance={18}/>
  </>;
}
