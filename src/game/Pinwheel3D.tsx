import {useEffect,useRef} from 'react';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';

// S08 주문 제작의 바람개비 3D 모형(2026-12-07). 모형은 블렌더로 빚었다(scripts/blender/pinwheel.py → pinwheel.glb).
// 장면 좌표는 장치 그림의 viewBox(500×260)와 같고 y만 뒤집었다. 그래서 그림 속 바람개비 자리에 그대로 겹친다.
// 모형은 미터 단위(날개 반지름 0.15, 축 높이 0.27)라서 SCALE을 곱하면 그림 속 크기(반지름 72)가 된다.
const W=500,H=260,SCALE=480,HUB_X=370,HUB_Y=-100,HUB_HEIGHT=.27,HUB_FRONT=.024,TURN=-.5;

export default function Pinwheel3D({spinning,onReady,onLost}:{spinning:boolean;onReady:()=>void;onLost:()=>void}){
 const host=useRef<HTMLDivElement>(null),live=useRef({spinning,onReady,onLost}),wake=useRef(()=>{});
 live.current={spinning,onReady,onLost};
 useEffect(()=>{wake.current();},[spinning]);
 useEffect(()=>{
  const el=host.current!;let renderer:THREE.WebGLRenderer;
  // WebGL을 못 쓰거나 모형을 못 받으면 아무것도 그리지 않는다. 그러면 장치 그림 속 바람개비가 그대로 남는다.
  try{renderer=new THREE.WebGLRenderer({antialias:true,alpha:true,powerPreference:'low-power'});}catch{return;}
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));el.appendChild(renderer.domElement);
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera();camera.position.set(250,-70,640);
  scene.add(new THREE.HemisphereLight(0xffffff,0x9aa58f,1.15));
  const sun=new THREE.DirectionalLight(0xffffff,1.5);sun.position.set(-200,300,500);scene.add(sun);
  // 그림과 같은 틀(가운데 맞춤, 남는 쪽은 여백)로 보이게 시야를 맞춘다. 카메라는 조금 위·왼쪽에 있어서 받침 윗면과 날개 두께가 보인다.
  function size(){
   const w=el.clientWidth,h=el.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);
   const a=w/h,vw=a>W/H?H*a:W,vh=a>W/H?H:W/a,near=10,k=near/camera.position.z,cx=W/2-camera.position.x,cy=-H/2-camera.position.y;
   camera.projectionMatrix.makePerspective((cx-vw/2)*k,(cx+vw/2)*k,(cy+vh/2)*k,(cy-vh/2)*k,near,2000);camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  }
  const calm=matchMedia('(prefers-reduced-motion: reduce)');
  let rotor:THREE.Object3D|undefined,speed=0,began=0,last=0,raf=0,shown=false,gone=false;
  // 펌프를 누르는 1초 박자마다 바람이 한 번씩 날개를 민다. 그래서 천천히 돌기 시작해 빨라지고, 바람이 끊기면 서서히 멈춘다.
  const tick=(now:number)=>{
   raf=0;if(!rotor)return;const dt=Math.min(.05,(now-last)/1000);last=now;
   const still=calm.matches||document.documentElement.dataset.reduced==='true',blowing=live.current.spinning&&!still;
   if(blowing){if(!began)began=now;const beat=(now-began)/1000%1;speed+=((beat>.12&&beat<.5?18:0)-.9*speed)*dt;}else{began=0;speed=still?0:speed-.9*speed*dt;}
   rotor.rotation.z-=speed*dt;el.dataset.turn=rotor.rotation.z.toFixed(2);renderer.render(scene,camera);
   if(!shown){shown=true;live.current.onReady();}
   if(blowing||speed>.03)raf=requestAnimationFrame(tick);
  };
  wake.current=()=>{if(!raf){last=performance.now();raf=requestAnimationFrame(tick);}};
  const resize=new ResizeObserver(()=>{size();wake.current();});resize.observe(el);size();
  new GLTFLoader().load('/assets/models/pinwheel.glb?v=2',gltf=>{
   if(gone)return;
   // 바람이 오는 왼쪽(관 끝)으로 살짝 돌려 세우고, 돌린 뒤에도 축이 그림 속 자리에 오게 놓는다.
   const model=gltf.scene;model.scale.setScalar(SCALE);model.rotation.y=TURN;
   model.position.set(HUB_X-Math.sin(TURN)*HUB_FRONT*SCALE,HUB_Y-HUB_HEIGHT*SCALE,-Math.cos(TURN)*HUB_FRONT*SCALE);
   scene.add(model);rotor=model.getObjectByName('Rotor');wake.current();
  });
  const lost=()=>live.current.onLost();renderer.domElement.addEventListener('webglcontextlost',lost);
  return()=>{
   gone=true;cancelAnimationFrame(raf);raf=1;resize.disconnect();wake.current=()=>{};renderer.domElement.removeEventListener('webglcontextlost',lost);
   scene.traverse(o=>{const m=o as THREE.Mesh;if(m.isMesh){m.geometry.dispose();(m.material as THREE.Material).dispose();}});
   renderer.dispose();renderer.domElement.remove();
  };
 },[]);
 return <div ref={host} className="s08-3d" aria-hidden="true"/>;
}
