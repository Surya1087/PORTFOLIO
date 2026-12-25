import {usePortraitFocus} from './usePortraitFocus'
import type { AvatarPointer } from './useAvatarPointer'
import {cameraGoal,framing,watchStops} from './cameraTrack'
import {useEffect, useMemo, useRef} from 'react'
import {useFrame, useLoader, useThree} from '@react-three/fiber'
import * as T from 'three'

import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import portraitUrl from '../generated/portrait.glb?url'

// Keep the original GLB as a compatibility path for browsers without a decoder.
class PortraitLoader extends GLTFLoader {
 override load(...[url, done, progress, fail]:Parameters<GLTFLoader['load']>){
  const original=()=>super.load('./Surya.glb',done,progress,fail)
  if(!MeshoptDecoder.supported)return original()
  this.setMeshoptDecoder(MeshoptDecoder)
  return super.load(url,done,progress,original)
 }
}

const fragment=`
 uniform sampler2D photo;
 uniform vec3 lens;
 uniform vec2 gaze;
 uniform float tracking;
 uniform float convergence;
 varying float portraitDepth;
 uniform float turn;
 varying vec2 source;
 varying vec3 light;
 varying vec3 tint;
 vec3 pixel(vec2 p){
   return texture2D(photo,p/1254.).rgb;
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
     vec2 center=eye+vec2(gaze.x*24.+(left?1.:-1.)*convergence,gaze.y*13.+2.);
     vec2 delta=(p-center)*vec2(1.+turn*.11,1.);
     // Sample the original clay grain from the clear upper part of the sclera.
     vec3 white=pixel(eye+vec2(q.x*.55,-15.+q.y*.25));
     white*=1.-.22*pow(abs(u),2.)-.15*smoothstep(0.,28.,q.y);
     vec3 iris=pixel(original+vec2(delta.x,-abs(delta.y)));

     iris=mix(iris,vec3(.009,.009,.008),.58*(1.-smoothstep(8.,11.,length(delta))));
     vec3 moved=mix(white,iris,1.-smoothstep(18.,20.5,length(delta)));
     rgb=mix(rgb,moved,inside*tracking);
   }
   float distanceToFocus = abs(portraitDepth-lens.x);
   float defocus = smoothstep(lens.y, lens.y + 21. + lens.y * 3., distanceToFocus);
   gl_FragColor=vec4(rgb*tint*light, lens.z>0. ? defocus : 1.);
   #include <colorspace_fragment>
 }
`

export default function Scene({onReady,pointer:input}:{pointer:AvatarPointer;onReady:(value:boolean)=>void}){
 useEffect(()=>{onReady(true)},[onReady])
 const mesh=useRef<T.Group>(null)
 const {scene}=useLoader(PortraitLoader,portraitUrl)
 const parts=useMemo(()=>{
  const list:T.Mesh<T.BufferGeometry,T.MeshBasicMaterial>[]=[]
  scene.traverse(child=>{if(child instanceof T.Mesh)list.push(child)})
  return list
 },[scene])
 const photo=parts.find(p=>p.material.map)?.material.map
 // The 10 hair locks are rigid and share a material. Batch by vertex layout
 // while keeping the larger pieces separate for close-up frustum culling.
 const batches=useMemo(()=>{
  const fixed:T.BufferGeometry[]=[]
  const textured:T.BufferGeometry[]=[]
  const painted:T.BufferGeometry[]=[]
  for(const part of parts){
   if(!part.name.startsWith('Fringe_'))fixed.push(part.geometry)
   else if(part.geometry.hasAttribute('uv'))textured.push(part.geometry)
   else painted.push(part.geometry)
  }
  const merged=[textured,painted].filter(group=>group.length).map(group=>mergeGeometries(group))
  return {merged,geometry:fixed.concat(merged)}
 },[parts])
 useEffect(()=>()=>{for(const geometry of batches.merged)geometry.dispose()},[batches])
 const lens=usePortraitFocus()
 const uniforms=useMemo(()=>({lens:{value:lens},photo:{value:photo},gaze:{value:new T.Vector2()},tracking:{value:0},convergence:{value:3},turn:{value:0}}),[lens,photo])
 const material=useMemo(()=>new T.ShaderMaterial({uniforms,vertexColors:true,fragmentShader:fragment,vertexShader:`
  varying float portraitDepth;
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
   portraitDepth=world.z*1254./length(modelMatrix[0].xyz);
   gl_Position=projectionMatrix*viewMatrix*world;
  }
 `}),[uniforms])
 const invalidate=useThree(store=>store.invalidate)
 const state=useMemo(()=>({
  eye:new T.Vector3(),pointer:new T.Vector2(),parallax:new T.Vector2(),progress:0,velocity:0,goal:0,initialized:false,moving:false
 }),[])
 // Wake only when a gesture changes the pose. Regular page scrolling can
 // continue through the reading holds without repainting the fixed canvas.
 useEffect(()=>{
  const point=input.current
  let stops:number[]=[]
  function onScroll(){
   const goal=cameraGoal(stops,window.scrollY)
   if(goal===state.goal)return
   state.goal=goal
   invalidate()
  }
  const unwatch=watchStops(next=>{
   stops=next
   onScroll()
   invalidate()
  })
  const wake=()=>invalidate()
  function restore(){
   onScroll()
   wake()
  }
  point.onChange=wake
  window.addEventListener('scroll',onScroll,{passive:true})
  window.addEventListener('pageshow',restore)
  return ()=>{
   unwatch()
   point.onChange=undefined
   window.removeEventListener('scroll',onScroll)
   window.removeEventListener('pageshow',restore)
  }
 },[input,invalidate,state])
 useFrame(({size},elapsed)=>{
  const {goal,parallax,pointer}=state
  // The clock includes idle time on the first frame after waking.
  const dt=Math.min(elapsed,state.moving ? .1 : 1/60)
  const cursor=input.current
  if(cursor.active) pointer.set(2*cursor.x/size.width-1,1-2*cursor.y/size.height)
  else pointer.set(0,0)
  if(!state.initialized){
   state.progress=goal
   state.initialized=true
  }
  // Critically damped travel keeps velocity continuous when the user reverses.
  const rate=8.8, decay=Math.exp(-rate*dt)
  const delta=state.progress-goal, impulse=state.velocity+rate*delta
  state.progress=goal+(delta+impulse*dt)*decay
  state.velocity=(state.velocity-rate*impulse*dt)*decay
  const travelling=Math.abs(state.progress-goal)>1e-5 || Math.abs(state.velocity)>1e-4
  if(!travelling){
   state.progress=goal
   state.velocity=0
  }
  const f=T.MathUtils.clamp(state.progress,0,7)
  const {at,zoom,x,y,portrait}=framing(f,size.width,size.height)
  // Keep fine details at narrow widths. Bypass postprocessing altogether
  // when the entire lens footprint would be below a third of a pixel.
  const radius=at(13)*(1-.09*portrait)
  lens.set(at(11),at(12),radius*size.height < .33 ? 0 : radius)
  const scale=size.height*zoom/1254
  const targetX=(x-.5)*size.width,targetY=(.5-y)*size.height
  const travel=T.MathUtils.smoothstep(f,.35,.9)*(1-T.MathUtils.smoothstep(f,4.15,4.85))
  parallax.lerp(pointer,1-Math.exp(-3.15*dt))
  const turning=parallax.distanceToSquared(pointer)>1e-8
  if(!turning)parallax.copy(pointer)
  const yaw=-at(5)+parallax.x*.07
  // Positive X rotation tilts the face down, while pointer Y is positive up.
  const pitch=at(6)-parallax.y*.063
  const model=mesh.current!
  model.scale.setScalar(scale*1254)
  uniforms.turn.value=Math.min(1,Math.abs(yaw)+Math.abs(pitch))
  model.rotation.set(pitch,yaw,0)
  const z=at(7)
  model.position.set(at(0)-627,627-at(1),z).applyQuaternion(model.quaternion).multiplyScalar(-scale)
  model.position.x+=targetX
  model.position.y+=targetY
  model.position.y=Math.min(model.position.y,scale*(690+23*travel)*Math.cos(pitch)-size.height*.5)
  const gaze=uniforms.gaze.value
  // Project the center between both eyes after the orbit and tilt.
  const eye=state.eye.set(9,211,222).applyQuaternion(model.quaternion).multiplyScalar(scale).add(model.position)
  const dx=pointer.x*size.width*.5-eye.x
  const dy=-pointer.y*size.height*.5+eye.y
  // Bring the pupils inward only as the cursor approaches the bridge.
  const near=1-T.MathUtils.smoothstep(Math.hypot(dx,dy)/scale,18,166)
  const convergence=2+near*12
  const gx=Math.tanh(dx/(size.width*.211)),gy=Math.tanh(dy/(size.height*.29))
  const tracking=cursor.active?1:0
  uniforms.convergence.value=T.MathUtils.damp(uniforms.convergence.value,convergence,19,dt)
  gaze.x=T.MathUtils.damp(gaze.x,gx,17,dt)
  gaze.y=T.MathUtils.damp(gaze.y,gy,17,dt)
  uniforms.tracking.value=T.MathUtils.damp(uniforms.tracking.value,tracking,25,dt)
  const looking=Math.abs(uniforms.tracking.value-tracking)>.0001 ||
   (cursor.active && (Math.abs(gaze.x-gx)+Math.abs(gaze.y-gy)>.0001 ||
    Math.abs(uniforms.convergence.value-convergence)>.001))
  state.moving=travelling||turning||looking
  if(state.moving)invalidate()
 })
 return <group ref={mesh}>
  {batches.geometry.map(geometry=><mesh key={geometry.uuid} geometry={geometry} material={material}/>)}
 </group>
}
