import {useEffect,useMemo,useRef} from 'react'
import {useFrame} from '@react-three/fiber'
import {EffectComposer, DepthOfField} from '@react-three/postprocessing'
import type {DepthOfFieldEffect} from 'postprocessing'
import * as T from 'three'

function portrait(){
 const bust=new T.Group(), head=new T.Group(),eyes:T.Group[]=[]
 bust.add(head)
 const skin='#bd7353', hair='#171c25',shirt='#30383d'
 const sphere=new T.SphereGeometry(1,36,24)
 function oval(parent:T.Group,c:string,x:number,y:number,z:number,w:number,h:number,d:number,angle=0){
  const m=new T.Mesh(sphere,new T.MeshStandardMaterial({color:c,roughness:.68}))
  m.position.set(x,y,z);m.scale.set(w,h,d);m.rotation.z=angle;parent.add(m);return m
 }
 function form(parent:T.Group,color:string,rows:number[][]){
  const geo=new T.LatheGeometry(rows.map(([y,r])=>new T.Vector2(r,y)),96)
  const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({color}))
  mesh.scale.z=.86;parent.add(mesh);return mesh
 }
 // A continuous face surface keeps the bridge, cheeks and jaw blended in profile.
 const profile=[[-1.16,0],[-1.125,.24],[-1.04,.425],[-.86,.61],[-.59,.766],[-.27,.866],[.04,.88],[.36,.88],[.63,.85],[.92,.738],[1.14,.49],[1.29,0]]
 const curve=new T.SplineCurve(profile.map(([y,r])=>new T.Vector2(y,r)))
 const samples=curve.getPoints(144)
 function radius(y:number){
  const j=samples.findIndex(p=>p.x>=y)
  if(j<=0)return 0
  const a=samples[j-1],b=samples[j]
  return T.MathUtils.lerp(a.y,b.y,(y-a.x)/(b.x-a.x))
 }
 function swell(x:number,y:number){
  const g=(cx:number,cy:number,w:number,h:number)=>Math.exp(-(((Math.abs(x)-cx)/w)**2+((y-cy)/h)**2))
  return .116*g(0,.012,.126,.335)+.187*g(0,-.179,.167,.136)
   +.079*g(.133,-.209,.079,.069)+.059*g(.452,-.19,.261,.219)
   -.055*g(.34,.116,.245,.151)+.039*g(.335,.373,.223,.102)
   +.052*g(0,-.548,.342,.155)+.068*g(0,-.855,.36,.19)
 }
 function depth(x:number,y:number){
  return Math.sqrt(Math.max(0,radius(y)**2-x*x))*.86+swell(x,y)
 }
 const face=new T.LatheGeometry(samples.map(p=>new T.Vector2(p.y,p.x)),160)
 const pos=face.attributes.position,colors=[]
 const complexion=new T.Color(skin),flush=new T.Color('#cf624f')
 for(let i=0;i<pos.count;i++){
  const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i)
  const front=T.MathUtils.smoothstep(z,.04,.32)
  pos.setZ(i,z*.86+front*swell(x,y))
  const warmth=.5*Math.exp(-(((Math.abs(x)-.48)/.28)**2+((y+.18)/.21)**2))+.37*Math.exp(-((x/.17)**2+((y+.2)/.11)**2))
  colors.push(...complexion.clone().lerp(flush,warmth*front).toArray())
 }
 face.setAttribute('color',new T.Float32BufferAttribute(colors,3));face.computeVertexNormals()
 head.add(new T.Mesh(face,new T.MeshStandardMaterial({vertexColors:true,roughness:.63})))
 oval(bust,skin,0,-1.33,-.09,.348,.84,.345)
 const torso=form(bust,shirt,[[-4,1.82],[-2.55,1.74],[-2.22,1.68],[-2.01,1.56],[-1.87,1.39],[-1.61,.66],[-1.51,.42],[-1.5,.31]])
 torso.scale.z=.54;torso.position.y=-.075
 oval(bust,'#1b2025',0,-1.61,0,.51,.114,.365)
 // Elliptical cross-sections with rounded ends for brows and wavy locks.
 function sweep(points:number[][],width:number,thickness:number,color:string,taper=.6){
  const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)))
  const geometry=new T.TubeGeometry(path,32,1,16)
  const vertices=geometry.attributes.position
  for(let row=0;row<=32;row++){
   const t=row/32,p=path.getPointAt(t),tangent=path.getTangentAt(t)
   const right=new T.Vector3().crossVectors(tangent,new T.Vector3(0,0,1)).normalize()
   const out=right.clone().cross(tangent)
   const r=.002+Math.pow(Math.sin(Math.PI*t),.36)*(1+taper*(.5-t))
   for(let k=0;k<=16;k++){
    const a=-k*Math.PI/8
    const q=p.clone().addScaledVector(right,width*r*Math.cos(a)).addScaledVector(out,thickness*r*Math.sin(a))
    vertices.setXYZ(row*17+k,q.x,q.y,q.z)
   }
  }
  geometry.computeVertexNormals()
  head.add(new T.Mesh(geometry,new T.MeshStandardMaterial({color,roughness:.57,side:T.DoubleSide})))
 }
 const lids:T.Group[]=[]
 oval(head,hair,0,.692,-.27,.966,.799,.927)
 for(const side of [-1,1]){
  const x=side*.339
  oval(head,skin,side*.878,-.172,-.02,.203,.32,.151,-side*.22)
  oval(head,'#a34c3c',side*.92,-.157,.101,.101,.194,.047,-side*.22)
  oval(head,skin,side*.898,-.234,.131,.074,.092,.036)
  oval(head,hair,side*.829,.48,.038,.124,.519,.36,side*.081)
  const socket=new T.Group()
  socket.position.set(x,.101,.687);head.add(socket);lids.push(socket)
  const rim=oval(socket,'#854434',0,.008,-.017,.219,.175,.15)
  rim.rotation.y=side*.23
  const white=oval(socket,'#fff5df',0,0,.007,.204,.158,.154)
  white.rotation.y=side*.22
  const pivot=new T.Group();socket.add(pivot);eyes.push(pivot)
  oval(pivot,'#291d19',0,0,.161,.077,.093,.018)
  oval(pivot,'#754628',0,-.003,.165,.069,.081,.016)
  oval(pivot,'#0e1016',0,.004,.175,.049,.061,.015)
  oval(pivot,'#ffffff',-.017,.039,.19,.016,.018,.005)
  oval(pivot,'#ffebce',.026,-.023,.19,.006,.007,.003)
  const lift=side===-1?.037:0
  const brow=[[.125,.366],[.245,.408+lift],[.391,.421+lift],[.516,.383],[.615,.303]]
  sweep(brow.map(([u,y])=>[side*u,y,depth(u,y)+.025]),.054,.034,hair,.42)
  const nx=side*.096,ny=-.243
  oval(head,'#723427',nx,ny,depth(nx,ny),.034,.014,.009,-side*.16)
 }
 // Smile follows the actual cheek surface. One continuous ivory strip avoids gaps.
 function band(color:string,center:(u:number)=>number,half:number,offset:number,bulge:number,width=.328){
  const geo=new T.PlaneGeometry(2,2,72,10),v=geo.attributes.position
  for(let j=0;j<v.count;j++){
   const u=v.getX(j),t=v.getY(j),x=width*u
   const fade=Math.pow(Math.max(0,1-u*u),.77)
   const y=center(u)+t*half*fade
   v.setXYZ(j,x,y,depth(x,y)+offset+bulge*fade*(1-t*t))
  }
  geo.computeVertexNormals()
  head.add(new T.Mesh(geo,new T.MeshStandardMaterial({color,roughness:.66})))
 }
 const smile=(u:number)=>-.559+.084*u*u+.018*u
 band('#a04b40',u=>smile(u)+.018*(1-u*u),.102,.004,.015)
 band('#c46955',u=>smile(u)-.031*(1-u*u),.107,.006,.021)
 band('#512526',smile,.078,.029,.004)
 band('#fff3dd',u=>smile(u*.936)+.019*(1-u*u),.046,.036,.006,.307)
 // A loose side part with overlapping, rounded tips.
 const locks=[
  [[-.13,1.357,.21],[-.49,1.263,.467],[-.835,.96,.376],[-.905,.526,.228]],
  [[-.13,1.406,.264],[-.407,1.195,.687],[-.677,.934,.667],[-.788,.551,.491]],
  [[-.18,1.303,.494],[-.249,1.039,.831],[-.461,.78,.857],[-.583,.557,.698]],
  [[-.266,1.347,.393],[-.207,1.078,.815],[-.068,.827,.903],[.135,.566,.791]],
  [[-.239,1.48,.173],[.013,1.247,.735],[.314,.944,.834],[.511,.601,.701]],
  [[-.087,1.428,.108],[.341,1.278,.475],[.595,.979,.649],[.732,.518,.582]],
  [[.245,1.374,.108],[.641,1.147,.389],[.833,.847,.393],[.842,.353,.289]],
  [[-.24,1.21,.561],[-.084,1.066,.893],[.122,.893,.934],[.31,.708,.83]]
 ]
 locks.forEach((points,i)=>sweep(points,[.172,.184,.115,.156,.181,.184,.178,.081][i],i===7?.061:.147,i%2?'#20242c':hair,.65))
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
   const r=radius(py),x=Math.sin(angle)*r
   pos.setXYZ(i,x,py,depth(x,py)+.009)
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
 return {bust,head,eyes,lids}
}

// Focus point, orbit yaw and elevation, visible height and horizontal framing.
const shots=[
 [0,-.53,0,0,-.04,5.25,0],
 [.525,-.178,.59,.79,-.11,1.79,.47],
 [.562,-.46,.469,1.03,.07,1.47,.493],
 [-.536,-.16,.585,-.681,.328,1.63,.478],
 [-.535,-.412,.51,-.82,-.46,1.78,.51],
 [0,-.485,0,-.08,-.19,5.19,.35],
 [0,-.35,0,.32,.05,4.5,.43],
 [0,-.2,0,-.25,.04,3.8,.54]
]

export default function Scene(){
 const {bust,eyes,lids,head}=useMemo(portrait,[])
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
  const goal=i+T.MathUtils.smoothstep(portion,.035,.965)
  const step=Math.min(dt,.11), rate=10.8, decay=Math.exp(-rate*step)
  const delta=state.progress-goal, impulse=state.velocity+rate*delta
  state.progress=goal+(delta+impulse*step)*decay
  state.velocity=(state.velocity-rate*impulse*step)*decay
  const f=reduce?0:T.MathUtils.clamp(state.progress,0,shots.length-1)
  const j=Math.min(Math.floor(f),shots.length-2)
  const u=f-j,mix=u*u*(3-2*u)
  const at=(k:number)=>T.MathUtils.lerp(shots[j][k],shots[j+1][k],.52*u+.48*mix)
  const time=clock.elapsedTime
  const blink=reduce?1:1-.964*Math.exp(-(((time%5.7-3.6)/.079)**2))
  lids.forEach(socket=>{socket.scale.y=blink})
  head.rotation.z=reduce?0:.013+.016*Math.sin(.85*time)
  head.rotation.x=reduce?0:-.006+.014*Math.sin(1.01*time)
  parallax.lerp(pointer,1-Math.exp(-3.5*dt))
  target.set(at(0),at(1),at(2))
  const yaw=at(3)+(reduce?0:parallax.x*.078),pitch=at(4)+(reduce?0:parallax.y*.058)
  const height=Math.exp(T.MathUtils.lerp(Math.log(shots[j][5]),Math.log(shots[j+1][5]),.5*(u+mix)))*Math.max(1,.586/ratio)
  const dist=height/(2*Math.tan(T.MathUtils.degToRad(12)))
  orbit.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch))
  camera.position.copy(target).addScaledVector(orbit,dist)
  camera.lookAt(target)
  offset.set(1,0,0).applyQuaternion(camera.quaternion)
  camera.position.addScaledVector(offset,at(6)*height*Math.min(ratio,1.94)*.5)
  camera.updateMatrixWorld()
  if(dof.current){
   dof.current.target?.copy(target)
   dof.current.bokehScale=reduce?0:.08+3.6*T.MathUtils.smoothstep(5.2-height,0,3.3)
  }
  eyes.forEach((eye,index)=>{
   eye.getWorldPosition(projected).project(camera)
   const dx=pointer.x-projected.x,dy=pointer.y-projected.y
   const near=state.active?Math.max(0,1-Math.hypot(dx*ratio,dy)*2.65):0
   const a=state.active?Math.tanh(dx*2.26)*.565+(index?-1:1)*near*.123:0
   const b=state.active?-Math.tanh(dy*2.1)*.432:0
   eye.rotation.order='YXZ'
   eye.rotation.y=T.MathUtils.damp(eye.rotation.y,a+(index?1:-1)*.065,18,dt)
   eye.rotation.x=T.MathUtils.damp(eye.rotation.x,b,18,dt)
   eye.scale.set(1.09,1,1)
  })
 })
 return <>
  <hemisphereLight args={['#fff7ef','#d9beb3',1.68]}/>
  <directionalLight position={[4,4,5]} intensity={2.28} color="#ffe1c8"/>
  <directionalLight position={[-4,2,-2]} intensity={3.6} color="#95ceff"/>
  <directionalLight position={[4,0,-3]} intensity={4} color="#ffcc98"/>
  <primitive object={bust}/>
  <EffectComposer multisampling={0}>
    <DepthOfField ref={dof} target={[0,0,0]} worldFocusRange={.09} height={300} bokehScale={2}/>
  </EffectComposer>
 </>
}
