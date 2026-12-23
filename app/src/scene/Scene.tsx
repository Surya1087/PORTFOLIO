import {useEffect,useMemo,useRef} from 'react'
import {useFrame} from '@react-three/fiber'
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
 function sticker(label:string,x:number,y:number,a:number,color:string,w:number){
  const c=document.createElement('canvas');c.width=256;c.height=128
  const ctx=c.getContext('2d')!;ctx.translate(128,64);ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='900 89px Arial';ctx.lineJoin='round'
  ctx.strokeStyle='white';ctx.lineWidth=22;ctx.strokeText(label,0,4);ctx.fillStyle=color;ctx.fillText(label,0,4)
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
  const m=new T.Mesh(new T.PlaneGeometry(w,w/2),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}))
  m.position.set(x,y,.88*Math.sqrt(.86*.86-x*x)+.026);m.rotation.set(0,x*1.23,a);head.add(m)
 }
 sticker('</>',-.493,-.207,.19,'#2950a9',.43)
 sticker('AI',.506,-.226,-.24,'#57258f',.405)
 sticker('★',-.609,-.405,-.3,'#ffb21b',.285)
 sticker('♥',.573,-.435,.23,'#dc3432',.29)
 return {bust,head,eyes}
}

export default function Scene(){
 const {bust,head,eyes}=useMemo(portrait,[])
 const mouse=useRef(new T.Vector2())
 const progress=useRef(0)
 useEffect(()=>{
  function move(e:PointerEvent){mouse.current.set(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2)}
  window.addEventListener('pointermove',move)
  return ()=>window.removeEventListener('pointermove',move)
 },[])
 useFrame(({camera,size,clock},dt)=>{
  const ratio=size.width/size.height
  const reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const y=window.scrollY/size.height
  const t=progress.current=T.MathUtils.damp(progress.current,y,7,dt)
  const k=T.MathUtils.smoothstep(t,0,1)
  const angle=reduce?0:k*(.44+.41*Math.sin(t*2.86))
  const distance=7.85+Math.max(0,.64-ratio)*10+(reduce?0:k*1.55*Math.cos(t*3))
  camera.position.set(0,0,distance);camera.lookAt(0,0,0)
  bust.position.set(-k*distance*ratio*.157,.54+.23*k*Math.sin(3*t),0)
  bust.rotation.y=angle
  head.rotation.z=reduce?0:.03+.035*Math.sin(clock.elapsedTime*.88)
  head.rotation.x=reduce?0:.035*Math.sin(clock.elapsedTime*1.2)-.065
  eyes.forEach((eye,i)=>{
   eye.position.x=(i?1:-1)*.321+(reduce?0:mouse.current.x*.076)-angle*.055
   eye.position.y=.093+(reduce?0:mouse.current.y*.054)
  })
 })
 return <>
  <hemisphereLight args={['#fff4ec','#be9181',1.46]}/>
  <directionalLight position={[4,4,5]} intensity={2.45} color="#ffe1c8"/>
  <directionalLight position={[-4,2,-2]} intensity={3.6} color="#95ceff"/>
  <directionalLight position={[4,0,-3]} intensity={4} color="#ffcc98"/>
  <primitive object={bust}/>
 </>
}
