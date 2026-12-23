import {useEffect,useMemo,useRef} from 'react'
import {useFrame} from '@react-three/fiber'
import {EffectComposer, DepthOfField} from '@react-three/postprocessing'
import type {DepthOfFieldEffect} from 'postprocessing'
import * as T from 'three'

function portrait(){
 const bust=new T.Group(), head=new T.Group(),eyes:T.Group[]=[]
 bust.add(head)
 const skin='#c88262', hair='#20252d',shirt='#30383d'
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
 const profile=[[-1.16,0],[-1.14,.26],[-1.05,.44],[-.87,.61],[-.65,.74],[-.25,.86],[.25,.89],[.61,.84],[.94,.68],[1.14,.4],[1.22,0]]
 form(head,skin,profile)
 oval(bust,skin,0,-1.49,-.09,.308,.92,.31)
 const torso=form(bust,shirt,[[-4,1.8],[-2.55,1.72],[-2.22,1.64],[-2.01,1.51],[-1.87,1.34],[-1.61,.66],[-1.51,.42],[-1.5,.31]])
 torso.scale.set(.92,1,.59);torso.position.y=-.32
 oval(bust,'#16191c',0,-1.86,0,.53,.112,.36)
 oval(head,hair,0,.74,-.288,.966,.76,.91)
 for(const side of [-1,1]){
  const x=side*.34
  oval(head,skin,side*.866,-.18,-.015,.208,.337,.15,-side*.24)
  oval(head,'#90412f',side*.92,-.18,.106,.105,.21,.052,-side*.24)
  oval(head,hair,side*.804,.54,.092,.135,.56,.37,side*.08)
  // The eyeball rotates under a fixed almond-shaped lid.
  const lid=oval(head,'#bb7658',x,.111,.583,.235,.176,.162)
  lid.rotation.y=side*.33
  const white=oval(head,'#fff8df',x,.103,.659,.191,.13,.132)
  white.rotation.y=side*.33
  const pivot=new T.Group()
  pivot.position.set(x,.103,.659)
  head.add(pivot);eyes.push(pivot)
  oval(pivot,'#473d32',0,0,.141,.049,.06,.012)
  oval(pivot,'#10151b',0,0,.151,.032,.041,.009)
  oval(pivot,'#ffffff',-.012,.024,.162,.011,.012,.006)
  stroke(hair,.043,[[side*.154,.398,.74],[side*.314,.435,.706],[side*.493,.386,.628],[side*.579,.311,.557]])
  oval(head,'#823f35',side*.098,-.264,.94,.044,.022,.027)
 }
 oval(head,skin,0,-.063,.74,.133,.245,.127)
 oval(head,'#cf8164',0,-.199,.826,.196,.13,.157)
 // Bent lips and a row of individual teeth.
 const lip=(u:number)=>-.609+.084*u-.084*u*u
 const depth=(u:number)=>.674-.138*u*u+.026*u
 for(let i=-30;i<=30;i++){
  const u=i/30,h=Math.sqrt(1-u*u)
  oval(head,'#59282d',u*.376,lip(u),depth(u),.024,.143*h+.01,.036)
  for(const sign of [-1,1])oval(head,sign>0?'#a95047':'#c57564',u*.376,lip(u)+sign*.118*h,depth(u)+.02,.038,.039,.041)
 }
 for(let i=-3;i<=3;i++){
  const u=i*.214
  oval(head,'#fff3d9',u*.376,lip(u)+.006,depth(u)+.028,.048,.069-.032*u*u,.024,.11-.29*u)
 }
 // Tapered, swept locks.
 for(let i=0;i<14;i++){
  const x=(i-6.5)*.115,side=i<5?-1:1
  const root=x*.72-.085,tip=x+.109*side
  const h=.64-.15*Math.abs(x)+.14*Math.sin(i*3.9)
  const z=.834-.53*x*x
  const curve=new T.CatmullRomCurve3([new T.Vector3(root,1.493-.38*x*x,.137),new T.Vector3(x-.116*side,1.09-.27*x*x,z*.92),new T.Vector3(tip,h,z)])
  const geo=new T.TubeGeometry(curve,24,1,16)
  const pos=geo.attributes.position
  for(let j=0;j<pos.count;j++){
   const t=Math.floor(j/17)/24,base=curve.getPointAt(t)
   const v=new T.Vector3().fromBufferAttribute(pos,j).sub(base).multiplyScalar(.005+.145*Math.pow(Math.sin(Math.PI*t),.68)*(1.34-.71*t)).add(base)
   pos.setXYZ(j,v.x,v.y,v.z)
  }
  geo.computeVertexNormals()
  head.add(new T.Mesh(geo,new T.MeshStandardMaterial({color:i%3===0?'#252e3a':hair,roughness:.82})))
 }
 // Map the graphics onto the curved cheeks, including at oblique camera angles.
 function sticker(label:string,theta:number,y:number,a:number,color:string,w:number){
  const c=document.createElement('canvas');c.width=512;c.height=196
  const ctx=c.getContext('2d')!;ctx.translate(256,98);ctx.textAlign='center';ctx.textBaseline='middle'
  ctx.font='900 132px Arial';ctx.lineJoin='round'
  ctx.scale(434/ctx.measureText(label).width,1)
  ctx.strokeStyle='#fffaf0';ctx.lineWidth=30;ctx.strokeText(label,0,6)
  ctx.strokeStyle='#232632';ctx.lineWidth=5;ctx.strokeText(label,0,6)
  ctx.fillStyle=color;ctx.fillText(label,0,6)
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  const geo=new T.PlaneGeometry(w,w*.39,36,18),pos=geo.attributes.position
  for(let i=0;i<pos.count;i++){
   const u=pos.getX(i),v=pos.getY(i)
   const angle=theta+(u*Math.cos(a)-v*Math.sin(a))/.81
   const py=y+v*Math.cos(a)+u*Math.sin(a)
   const j=profile.findIndex(row=>row[0]>=py)
   const [low,r0]=profile[j-1],[high,r1]=profile[j]
   const r=T.MathUtils.lerp(r0,r1,(py-low)/(high-low))+.009
   pos.setXYZ(i,Math.sin(angle)*r,py,Math.cos(angle)*r*.86)
  }
  geo.computeVertexNormals()
  head.add(new T.Mesh(geo,new T.MeshStandardMaterial({map,transparent:true,alphaTest:.22,roughness:.68})))
 }
 sticker('I ♥ DIT',.681,-.181,-.13,'#252334',.599)
 sticker('ML',.805,-.486,-.45,'#5083bf',.478)
 sticker('</>',-.687,-.157,.178,'#376ca2',.473)
 sticker('AI',-.769,-.413,.23,'#ffba48',.349)
 sticker('★',-1.117,-.319,.12,'#c95265',.245)
 sticker('∞',1.138,.116,.41,'#f7b031',.235)
 sticker('☀',-.34,.553,.15,'#ffba25',.266)
 sticker('Py',1.182,-.296,.1,'#327bb1',.196)
 const badge=document.createElement('canvas');badge.width=512;badge.height=160
 const ctx=badge.getContext('2d')!;ctx.textAlign='center';ctx.font='900 118px Arial';ctx.lineJoin='round'
 ctx.strokeStyle='white';ctx.lineWidth=23;ctx.strokeText('SURYA',256,121)
 ctx.strokeStyle='#202431';ctx.lineWidth=8;ctx.strokeText('SURYA',256,121)
 ctx.fillStyle='#e5ef58';ctx.fillText('SURYA',256,121)
 const badgeMap=new T.CanvasTexture(badge);badgeMap.colorSpace=T.SRGBColorSpace
 const badgeGeo=new T.PlaneGeometry(.52,.153,32,12),v=badgeGeo.attributes.position
 for(let i=0;i<v.count;i++){
  const x=v.getX(i), y=v.getY(i)
  v.setXYZ(i,x,y-.082-1.12*x*x,.992-3.32*x*x-.46*y)
 }
 head.add(new T.Mesh(badgeGeo,new T.MeshBasicMaterial({map:badgeMap,transparent:true,alphaTest:.24})))
 return {bust,head,eyes}
}

// Focus point, orbit yaw and elevation, visible height and horizontal framing.
const shots=[
 [0,-.53,0,0,-.04,5.25,0],
 [.525,-.178,.59,.79,-.11,1.42,.49],
 [.562,-.46,.469,1.21,.07,1.05,.493],
 [-.536,-.16,.585,-.835,.395,1.12,.478],
 [-.535,-.412,.51,-.92,-.74,1.34,.51],
 [0,-.485,0,-.08,-.19,5.19,.35],
 [0,-.35,0,.32,.05,4.5,.43],
 [0,-.2,0,-.25,.04,3.8,.54]
]

export default function Scene(){
 const {bust,eyes}=useMemo(portrait,[])
 const dof=useRef<DepthOfFieldEffect>(null)
 const state=useMemo(()=>({
  pointer:new T.Vector2(),parallax:new T.Vector2(),projected:new T.Vector3(),target:new T.Vector3(),
  orbit:new T.Vector3(),offset:new T.Vector3(),progress:0,stops:[0],reduce:false,active:false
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
 useFrame(({camera,size},dt)=>{
  const {stops,parallax,pointer,projected,target,orbit,offset,reduce}=state
  const ratio=size.width/size.height
  let i=0
  while(i<stops.length-2 && scrollY>=stops[i+1])i++
  const portion=T.MathUtils.clamp((scrollY-stops[i])/Math.max(1,stops[i+1]-stops[i]),0,1)
  const t=i>=5?portion:T.MathUtils.smoothstep(portion,i===0?.09:.28,.75)
  state.progress=T.MathUtils.damp(state.progress,i+t,8.5,dt)
  const f=reduce?0:state.progress,j=Math.min(Math.floor(f),shots.length-2)
  const at=(k:number)=>T.MathUtils.lerp(shots[j][k],shots[j+1][k],f-j)
  parallax.lerp(pointer,1-Math.exp(-3.5*dt))
  target.set(at(0),at(1),at(2))
  const yaw=at(3)+(reduce?0:parallax.x*.078),pitch=at(4)+(reduce?0:parallax.y*.058)
  const height=at(5)*Math.max(1,.586/ratio)
  const dist=height/(2*Math.tan(T.MathUtils.degToRad(12)))
  orbit.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch))
  camera.position.copy(target).addScaledVector(orbit,dist)
  camera.lookAt(target)
  offset.set(1,0,0).applyQuaternion(camera.quaternion)
  camera.position.addScaledVector(offset,at(6)*height*Math.min(ratio,1.94)*.5)
  camera.updateMatrixWorld()
  if(dof.current){
   dof.current.target?.copy(target)
   dof.current.bokehScale=reduce?0:.17+6.2*T.MathUtils.smoothstep(5.2-height,0,3.3)
  }
  eyes.forEach((eye,index)=>{
   eye.getWorldPosition(projected).project(camera)
   const dx=pointer.x-projected.x,dy=pointer.y-projected.y
   const near=state.active?Math.max(0,1-Math.hypot(dx*ratio,dy)*2.65):0
   const a=state.active?Math.tanh(dx*2.26)*.652+(index?-1:1)*near*.37:0
   const b=state.active?-Math.tanh(dy*2.1)*.534:0
   eye.rotation.order='YXZ'
   eye.rotation.y=T.MathUtils.damp(eye.rotation.y,a+(index?1:-1)*.065,18,dt)
   eye.rotation.x=T.MathUtils.damp(eye.rotation.x,b,18,dt)
   eye.scale.set(1.19,1,1)
  })
 })
 return <>
  <hemisphereLight args={['#fff7ef','#d9beb3',2.04]}/>
  <directionalLight position={[4,4,5]} intensity={1.62} color="#ffe1c8"/>
  <directionalLight position={[-4,2,-2]} intensity={3.6} color="#95ceff"/>
  <directionalLight position={[4,0,-3]} intensity={4} color="#ffcc98"/>
  <primitive object={bust}/>
  <EffectComposer multisampling={0}>
    <DepthOfField ref={dof} target={[0,0,0]} worldFocusRange={.09} height={360} bokehScale={2}/>
  </EffectComposer>
 </>
}
