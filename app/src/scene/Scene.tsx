import {cameraTrack} from './cameraTrack'
import {useEffect, useMemo, useRef} from 'react'
import {useFrame, useLoader} from '@react-three/fiber'
import * as T from 'three'

import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'

const fragment=`
 uniform sampler2D photo;
 uniform vec2 gaze;
 uniform float tracking;
 varying float focusBlur;
 uniform float turn;
 varying vec2 source;
 varying vec3 light;
 varying vec3 tint;
 vec3 pixel(vec2 p){
   return texture2D(photo,p/1254.,focusBlur).rgb;
 }
 void main(){
   vec2 p=source;
   vec3 rgb=(p.x==0. && p.y==0.)?vec3(1.):pixel(p);
   if(tracking>.001 && p.y>380. && p.y<448. && p.x>480. && p.x<794.){
     bool left=p.x<631.;
     vec2 eye=left?vec2(535.,416.):vec2(739.,416.);
     vec2 q=p-eye;
     float u=q.x/50.;
     float h=sqrt(max(0.,1.-u*u));
     float top=4.-36.*h;
     float bottom=4.+24.*h;
     float inside=smoothstep(0.,3.,min(q.y-top,bottom-q.y))*step(abs(u),1.);
     vec2 original=left?vec2(540.,435.):vec2(734.,436.);
     vec2 center=eye+vec2(gaze.x*24.+(left?3.:-3.),gaze.y*13.+2.);
     vec2 delta=(p-center)*vec2(1.+turn*.11,1.);
     // Sample the original clay grain from the clear upper part of the sclera.
     vec3 white=pixel(eye+vec2(q.x*.55,-15.+q.y*.25));
     white*=1.-.22*pow(abs(u),2.)-.15*smoothstep(0.,28.,q.y);
     vec3 iris=pixel(original+vec2(delta.x,-abs(delta.y)));

     iris=mix(iris,vec3(.009,.009,.008),.58*(1.-smoothstep(8.,11.,length(delta))));
     vec3 moved=mix(white,iris,1.-smoothstep(18.,20.5,length(delta)));
     rgb=mix(rgb,moved,inside*tracking);
   }
   gl_FragColor=vec4(rgb*tint*light,1.);
   #include <colorspace_fragment>
 }
`

export default function Scene({onReady,paused}:{paused:boolean;onReady:(value:boolean)=>void}){
 useEffect(()=>{onReady(true)},[onReady])
 const mesh=useRef<T.Group>(null)
 const {scene}=useLoader(GLTFLoader,'./Surya.glb')
 const parts=useMemo(()=>{
  const list:T.Mesh<T.BufferGeometry,T.MeshBasicMaterial>[]=[]
  scene.traverse(child=>{if(child instanceof T.Mesh)list.push(child)})
  return list
 },[scene])
 const photo=parts.find(p=>p.material.map)?.material.map
 const uniforms=useMemo(()=>({photo:{value:photo},gaze:{value:new T.Vector2()},tracking:{value:0},turn:{value:0}}),[photo])
 const material=useMemo(()=>new T.ShaderMaterial({uniforms,vertexColors:true,fragmentShader:fragment,vertexShader:`
  varying float focusBlur;
  varying vec2 source;
  varying vec3 tint;
  varying vec3 light;
  uniform float turn;
  void main(){
   source=uv*1254.;
   tint=color;
   vec3 n=normalize(normalMatrix*normal);
   float key=max(0.,dot(n,normalize(vec3(.55,.61,.62))));
   float rim=pow(1.-abs(n.z),3.);
   light=mix(vec3(1.),vec3(.67+.49*key)+rim*vec3(.18,.23,.29),turn);
   vec4 world=modelMatrix*vec4(position,1.);
   float depth=abs(world.z)*1254./length(modelMatrix[0].xyz);
   focusBlur=smoothstep(.16,.8,turn)*smoothstep(18.,152.,depth)*2.8;
   gl_Position=projectionMatrix*viewMatrix*world;
  }
 `}),[uniforms])
 const state=useMemo(()=>({
  eye:new T.Vector3(),pointer:new T.Vector2(),parallax:new T.Vector2(),progress:0,velocity:0,stops:[0],active:false,drawn:false,lastWidth:0,lastHeight:0
 }),[])
 useEffect(()=>{
  const entries=Array.from(document.querySelectorAll('.tl-entry'))
  const gallery=document.querySelector('.wk-gallery')
  function measure(){
   const top=(el:Element)=>el.getBoundingClientRect().top+scrollY
   const end=gallery?top(gallery):document.body.scrollHeight
   state.stops=[0,...entries.map(e=>top(e)-innerHeight*.3),end,end+innerWidth]
  }
  function move(e:PointerEvent){
   if((e.pointerType==='touch') !== (e.type==='pointerup'))return
   state.active=true
   state.pointer.set(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2)
  }
  function reset(e:Event){if(e instanceof PointerEvent && e.pointerType==='touch')return;state.active=false;state.pointer.set(0,0)}
  const observer=new ResizeObserver(measure)
  observer.observe(document.body);entries.forEach(el=>observer.observe(el))
  measure()
  window.addEventListener('resize',measure)
  window.addEventListener('pointermove',move,{passive:true,capture:true})
  window.addEventListener('pointerup',move,{passive:true})
  window.addEventListener('blur',reset)
  document.addEventListener('pointerleave',reset)
  return ()=>{
   window.removeEventListener('resize',measure)
   window.removeEventListener('pointermove',move,true)
   window.removeEventListener('pointerup',move)
   window.removeEventListener('blur',reset)
   document.removeEventListener('pointerleave',reset)
  }
 },[state])
 useFrame(({size},dt)=>{
  const {stops,parallax,pointer}=state
  if(paused && state.drawn && size.width===state.lastWidth && size.height===state.lastHeight) return
  state.drawn=true
  state.lastWidth=size.width
  state.lastHeight=size.height
  if(paused){state.progress=0;state.velocity=0;pointer.set(0,0);parallax.set(0,0)}
  const ratio=size.width/size.height
  let i=0
  while(i<stops.length-2 && scrollY>=stops[i+1])i++
  const portion=T.MathUtils.clamp((scrollY-stops[i])/Math.max(1,stops[i+1]-stops[i]),0,1)
  // Exact critically damped response. Preserve velocity across scroll reversals.
  const goal=paused?0:i+portion
  const step=Math.min(dt,.11), rate=10.5, decay=Math.exp(-rate*step)
  const delta=state.progress-goal, impulse=state.velocity+rate*delta
  state.progress=goal+(delta+impulse*step)*decay
  state.velocity=(state.velocity-rate*impulse*step)*decay
  const f=T.MathUtils.clamp(state.progress,0,7)
  const at=cameraTrack(f)
  const mobile=1-T.MathUtils.smoothstep(ratio,.55,1.2)
  const travel=T.MathUtils.smoothstep(f,.29,.75)*(1-T.MathUtils.smoothstep(f,4.12,4.92))
  const zoom=at(2)*(1-.34*mobile*travel-(.047+.08*mobile)*(1-T.MathUtils.smoothstep(f,.29,.48)))
  const scale=size.height*zoom/1254
  const anchorX=.5+(at(3)-.5)*(1-.52*mobile)
  const anchorY=at(4)+.1*mobile*travel
  const targetX=(anchorX-.5)*size.width,targetY=(.5-anchorY)*size.height
  parallax.lerp(pointer,1-Math.exp(-3.8*dt))
  const yaw=-at(5)+parallax.x*.07
  const pitch=at(6)+parallax.y*.063
  const model=mesh.current!
  model.scale.setScalar(scale*1254)
  uniforms.turn.value=Math.min(1,Math.abs(yaw)+Math.abs(pitch))
  model.rotation.set(pitch,yaw,0)
  const z=at(7)
  model.position.set(at(0)-627,627-at(1),z).applyQuaternion(model.quaternion).multiplyScalar(-scale)
  model.position.x+=targetX
  model.position.y+=targetY
  model.position.y=Math.min(model.position.y,scale*(625+88*travel)*Math.cos(pitch)-size.height*.5)
  const gaze=uniforms.gaze.value
  // Project the center between both eyes after the orbit and tilt.
  const eye=state.eye.set(9,211,222).applyQuaternion(model.quaternion).multiplyScalar(scale).add(model.position)
  const dx=pointer.x*size.width*.5-eye.x
  const dy=-pointer.y*size.height*.5+eye.y
  gaze.x=T.MathUtils.damp(gaze.x,Math.tanh(dx/(size.width*.211)),17,dt)
  gaze.y=T.MathUtils.damp(gaze.y,Math.tanh(dy/(size.height*.29)),17,dt)
  uniforms.tracking.value=T.MathUtils.damp(uniforms.tracking.value,state.active&&!paused?1:0,25,dt)
 })
 return <group ref={mesh}>
  {parts.map(part=><mesh key={part.uuid} name={part.name} geometry={part.geometry} material={material}/>)}
 </group>
}
