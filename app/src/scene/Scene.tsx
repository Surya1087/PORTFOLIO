import {useEffect,useMemo,useRef} from 'react'
import {useFrame} from '@react-three/fiber'
import {EffectComposer, DepthOfField} from '@react-three/postprocessing'
import type {DepthOfFieldEffect} from 'postprocessing'
import * as T from 'three'

function portrait(){
 const bust=new T.Group(), head=new T.Group(),eyes:T.Group[]=[]
 bust.add(head)
 const skin='#b66b49', hair='#161922',shirt='#24272a'
 const sphere=new T.SphereGeometry(1,48,36)
 function oval(parent:T.Group,c:string,x:number,y:number,z:number,w:number,h:number,d:number,angle=0){
  const m=new T.Mesh(sphere,new T.MeshStandardMaterial({color:c,roughness:.68}))
  m.position.set(x,y,z);m.scale.set(w,h,d);m.rotation.z=angle;parent.add(m);return m
 }
 function stroke(color:string,r:number,pts:number[][]){
  const curve=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p)))
  head.add(new T.Mesh(new T.TubeGeometry(curve,32,r,12),new T.MeshStandardMaterial({color})))
 }
 function form(parent:T.Group,color:string,rows:number[][]){
  const geo=new T.LatheGeometry(rows.map(([y,r])=>new T.Vector2(r,y)),96)
  const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({color}))
  mesh.scale.z=.86;parent.add(mesh);return mesh
 }
 form(head,skin,[[-1.16,0],[-1.14,.26],[-1.05,.44],[-.87,.61],[-.65,.74],[-.25,.86],[.25,.89],[.61,.84],[.94,.68],[1.14,.4],[1.22,0]])
 oval(bust,skin,0,-1.36,-.09,.35,.79,.34)
 form(bust,shirt,[[-4,1.8],[-2.55,1.72],[-2.22,1.64],[-2.01,1.51],[-1.87,1.34],[-1.61,.66],[-1.51,.42],[-1.5,.31]]).scale.z=.55
 oval(bust,'#16191c',0,-1.54,0,.53,.112,.36)
 oval(head,hair,0,.62,-.19,.966,.82,.94)
 for(const side of [-1,1]){
  const x=side*.337
  oval(head,skin,side*.866,-.18,-.015,.208,.337,.15,-side*.24)
  oval(head,'#90412f',side*.92,-.18,.106,.105,.21,.052,-side*.24)
  oval(head,hair,side*.804,.54,.092,.135,.56,.37,side*.08)
  oval(head,'#874b33',x,.108,.675,.227,.192,.115)
  oval(head,'#fff6e3',x,.103,.69,.218,.184,.14)
  const iris=new T.Group();eyes.push(iris);head.add(iris);iris.position.set(x,.093,.829)
  oval(iris,'#32221d',0,0,0,.097,.108,.025)
  oval(iris,'#0e1016',0,0,.017,.061,.071,.019)
  oval(iris,'white',-.028,.04,.037,.023,.023,.011)
  stroke(hair,.049,[[side*.145,.405,.784],[side*.31,.465,.739],[side*.495,.44,.62],[side*.612,.374,.536]])
  oval(head,'#75392d',side*.089,-.223,.93,.038,.023,.029)
 }
 oval(head,skin,0,-.077,.766,.126,.254,.14)
 oval(head,'#c27a59',0,-.168,.845,.168,.129,.145)
 oval(head,'#632d29',0,-.576,.646,.34,.143,.085)
 oval(head,'#ffefdd',0,-.55,.681,.303,.096,.057)
 stroke('#ac5644',.027,[[-.24,-.68,.628],[0,-.72,.66],[.24,-.68,.628]])
 for(let i=0;i<11;i++){
  const x=(i-5)*.139
  const lock=oval(head,i%2?'#1c2029':hair,x,1.055-.26*x*x,.63-.54*x*x,.173,.395+.091*Math.sin(i*2),.194,x<-.25?-.54:.55)
  lock.rotation.x=-.41
 }
 return {bust,head,eyes}
}

// Scroll stop, aim point, yaw, pitch, view height and lateral framing.
// The opening moves to screen right before the camera closes on the near eye.
const shots=[
 [0,0,-.48,0,0,-.04,5.44,0],
 [.29,0,-.48,0,0,-.04,5.44,0],
 [.484,.02,-.175,.17,.306,-.108,3.35,-.531],
 [.582,.18,-.061,.48,.593,-.122,1.91,.014],
 [.72,.415,-.012,.713,.816,-.104,1.32,.474],
 [1.12,.415,-.012,.713,.816,-.104,1.32,.474],
 [1.85,.495,-.213,.626,1.264,.047,1.145,.411],
 [2.12,.495,-.213,.626,1.264,.047,1.145,.411],
 [2.49,.018,.073,.814,.008,.061,.931,.238],
 [2.86,-.391,-.038,.683,-.765,.362,1.135,.465],
 [3.12,-.391,-.038,.683,-.765,.362,1.135,.465],
 [3.86,-.451,-.119,.67,-.883,-.623,1.369,.493],
 [4.1,-.451,-.119,.67,-.883,-.623,1.369,.493],
 [4.54,-.26,-.29,.32,-.49,-.265,2.803,.499],
 [4.9,0,-.45,0,-.09,-.046,5.18,.36],
 [5.16,0,-.45,0,-.09,-.046,5.18,.36],
 [6,0,-.35,0,.32,.05,4.5,.43],
 [7,0,-.2,0,-.25,.04,3.8,.54]
]
// Monotone cubic interpolation preserves continuity without overshooting a pose.
function cameraTrack(f:number){
 let j=0
 while(j<shots.length-2 && f>shots[j+1][0]) j++
 const start=shots[j],end=shots[j+1],span=end[0]-start[0],u=T.MathUtils.clamp((f-start[0])/span,0,1)
 return (col:number)=>{
  const k=col+1
  const value=(n:number)=>k===6?Math.log(shots[n][k]):shots[n][k]
  function slope(n:number){
   if(n===0||n===shots.length-1)return 0
   const a=(value(n)-value(n-1))/(shots[n][0]-shots[n-1][0])
   const b=(value(n+1)-value(n))/(shots[n+1][0]-shots[n][0])
   return a*b<=0?0:2*a*b/(a+b)
  }
  const v=T.MathUtils.lerp(value(j),value(j+1),u*u*(3-2*u))+span*u*(1-u)*((1-u)*slope(j)-u*slope(j+1))
  return k===6?Math.exp(v):v
 }
}

export default function Scene(){
 const {bust,eyes,head}=useMemo(portrait,[])
 const dof=useRef<DepthOfFieldEffect>(null)
 const state=useMemo(()=>({
  pointer:new T.Vector2(),parallax:new T.Vector2(),projected:new T.Vector3(),target:new T.Vector3(),
  orbit:new T.Vector3(),offset:new T.Vector3(),progress:0,velocity:0,stops:[0],reduce:false,active:false
 }),[])
 useEffect(()=>{
  const entries=Array.from(document.querySelectorAll('.tl-entry'))
  const gallery=document.querySelector('.wk-gallery')
  const media=matchMedia('(prefers-reduced-motion: reduce)')
  function measure(){
   state.reduce=media.matches
   const top=(el:Element)=>el.getBoundingClientRect().top+scrollY
   const end=gallery?top(gallery):document.body.scrollHeight
   state.stops=[0,...entries.map(e=>top(e)-innerHeight*.3),end,end+innerWidth]
  }
  function move(e:PointerEvent){
   state.active=true
   state.pointer.set(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2)
  }
  function reset(){state.active=false;state.pointer.set(0,0)}
  const observer=new ResizeObserver(measure)
  observer.observe(document.body);entries.forEach(el=>observer.observe(el))
  measure()
  media.addEventListener('change',measure)
  window.addEventListener('resize',measure)
  window.addEventListener('pointermove',move,{passive:true,capture:true})
  window.addEventListener('blur',reset)
  document.addEventListener('pointerleave',reset)
  return ()=>{
   observer.disconnect();media.removeEventListener('change',measure)
   window.removeEventListener('resize',measure)
   window.removeEventListener('pointermove',move,true)
   window.removeEventListener('blur',reset)
   document.removeEventListener('pointerleave',reset)
  }
 },[state])
 useFrame(({camera,size,clock},dt)=>{
  const {stops,parallax,pointer,projected,target,orbit,offset,reduce}=state
  const ratio=size.width/size.height
  let i=0
  while(i<stops.length-2 && scrollY>=stops[i+1])i++
  const portion=T.MathUtils.clamp((scrollY-stops[i])/Math.max(1,stops[i+1]-stops[i]),0,1)
  // Exact critically damped response. Preserve velocity across scroll reversals.
  const goal=i+portion
  const step=Math.min(dt,.11), rate=12.4, decay=Math.exp(-rate*step)
  const delta=state.progress-goal, impulse=state.velocity+rate*delta
  state.progress=goal+(delta+impulse*step)*decay
  state.velocity=(state.velocity-rate*impulse*step)*decay
  const f=reduce?0:T.MathUtils.clamp(state.progress,0,7)
  const at=cameraTrack(f)
  const time=clock.elapsedTime
  head.rotation.z=reduce?0:.03+.035*Math.sin(time*.88)
  head.rotation.x=reduce?0:.035*Math.sin(time*1.2)-.065
  parallax.lerp(pointer,1-Math.exp(-3.5*dt))
  target.set(at(0),at(1),at(2))
  const yaw=at(3)+(reduce?0:parallax.x*.078),pitch=at(4)+(reduce?0:parallax.y*.058)
  const height=at(5)*Math.max(1,T.MathUtils.lerp(.59,.835,T.MathUtils.smoothstep(f,0,.94)*(1-T.MathUtils.smoothstep(f,4,5)))/ratio)
  const dist=height/(2*Math.tan(T.MathUtils.degToRad(12)))
  orbit.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch))
  camera.position.copy(target).addScaledVector(orbit,dist)
  camera.lookAt(target)
  offset.set(1,0,0).applyQuaternion(camera.quaternion)
  camera.position.addScaledVector(offset,at(6)*height*Math.min(ratio,1.94)*.5*(ratio<.85?.69:1))
  camera.updateMatrixWorld()
  if(dof.current){
   dof.current.target?.copy(target)
   dof.current.bokehScale=reduce?0:.08+3.05*T.MathUtils.smoothstep(5.2-height,0,3.3)
  }
  eyes.forEach((eye,i)=>{
   eye.getWorldPosition(projected).project(camera)
   const x=state.active?Math.tanh(2*(pointer.x-projected.x))*.086:0
   const y=state.active?Math.tanh(2*(pointer.y-projected.y))*.059:0
   eye.position.x=T.MathUtils.damp(eye.position.x,(i?1:-1)*.321+x,18,dt)
   eye.position.y=T.MathUtils.damp(eye.position.y,.093+y,18,dt)
  })
 })
 return <>
  <hemisphereLight args={['#fff4ec','#be9181',1.46]}/>
  <directionalLight position={[4,4,5]} intensity={2.45} color="#ffe1c8"/>
  <directionalLight position={[-4,2,-2]} intensity={3.6} color="#95ceff"/>
  <directionalLight position={[4,0,-3]} intensity={4} color="#ffcc98"/>
  <primitive object={bust}/>
  <EffectComposer multisampling={0}>
    <DepthOfField ref={dof} target={[0,0,0]} worldFocusRange={.09} height={300} bokehScale={2}/>
  </EffectComposer>
 </>
}
