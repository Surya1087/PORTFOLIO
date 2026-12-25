import type { AvatarPointer } from './useAvatarPointer'
import {useEffect,useRef} from 'react'
import {cameraGoal,framing,watchStops} from './cameraTrack'

// Same front portrait and scroll framing for browsers without WebGL.
export default function PortraitFallback({pointer}:{pointer:AvatarPointer}){
 const ref=useRef<HTMLDivElement>(null)
 useEffect(()=>{
  const layer=ref.current!
  let stops:number[]=[]
  const eyes=layer.querySelector('svg')!
  const cursor=pointer.current
  const pupils=eyes.querySelectorAll('circle')
  function aim(){
   eyes.style.opacity=cursor.active?'1':'0'
   if(!cursor.active)return
   const rect=layer.getBoundingClientRect()
   const dx=23*Math.tanh((cursor.x-rect.left-rect.width*.506)/240)
   const dy=12*Math.tanh((cursor.y-rect.top-rect.height*.332)/180)
   pupils.forEach(p=>p.style.transform='translate('+dx+'px,'+dy+'px)')
  }
  cursor.onChange=aim
  layer.addEventListener('transitionend',aim)
  let frame=0
  function render(){
   frame=0
   aim()
   const f=cameraGoal(stops,scrollY)
   const shot=framing(f,innerWidth,innerHeight)
   const side=innerHeight*shot.zoom
   const x=innerWidth*shot.x-side*shot.at(0)/1254
   const y=Math.max(innerHeight-side,innerHeight*shot.y-side*shot.at(1)/1254)
   layer.style.transform='translate3d('+x+'px,'+y+'px,0) scale('+side/1254+')'
  }
  function update(){if(!frame)frame=requestAnimationFrame(render)}
  const unwatch=watchStops(next=>{stops=next; update()})
  window.addEventListener('scroll',update,{passive:true})
  return ()=>{
   cursor.onChange=undefined
   layer.removeEventListener('transitionend',aim)
   cancelAnimationFrame(frame)
   window.removeEventListener('scroll',update)
   unwatch()
  }
 },[pointer])
 return <div ref={ref} style={{width:1254,height:1254,transformOrigin:'0 0',transition:'transform .2s ease-out'}}>
   <img src="./avatar.png" width="1254" height="1254" alt=""/>
   <svg viewBox="0 0 1254 1254" style={{position:'absolute',inset:0,opacity:0,transition:'opacity .1s'}}>
    <defs>
     <radialGradient id="sclera" cy=".37" r=".69"><stop stopColor="#f3e6d1"/><stop offset="1" stopColor="#9b8e79"/></radialGradient>
     <clipPath id="lids"><path d="M485 419 Q494 383 535 383 Q577 385 584 421 C582 448 494 454 485 419 M690 421 Q694 384 738 385 Q778 385 789 419 C782 451 694 449 690 421"/></clipPath>
    </defs>
    <g clipPath="url(#lids)">
     {[535,739].map(x=><g key={x}><ellipse cx={x} cy="416" rx="53" ry="35" fill="url(#sclera)"/>
      <circle cx={x} cy="417" r="20" fill="#302e2a" style={{transition:'transform .09s'}}/>
      <circle cx={x} cy="417" r="10" fill="#151513" style={{transition:'transform .09s'}}/></g>)}
    </g>
   </svg>
 </div>
}
