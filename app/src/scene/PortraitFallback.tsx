import {useEffect,useRef} from 'react'
import {cameraTrack} from './cameraTrack'

// Same front portrait and scroll framing for browsers without WebGL.
export default function PortraitFallback({paused}:{paused:boolean}){
 const ref=useRef<HTMLDivElement>(null)
 useEffect(()=>{
  const layer=ref.current!
  if(paused && layer.style.transform) return
  const entries=Array.from(document.querySelectorAll('.tl-entry'))
  const gallery=document.querySelector('.wk-gallery')
  const eyes=layer.querySelector('svg')!
  const move=(e:PointerEvent)=>{
   if(paused || (e.pointerType==='touch') !== (e.type==='pointerup'))return
   const rect=layer.getBoundingClientRect()
   const dx=23*Math.tanh((e.clientX-rect.left-rect.width*.506)/240)
   const dy=12*Math.tanh((e.clientY-rect.top-rect.height*.332)/180)
   eyes.style.opacity='1'
   eyes.querySelectorAll('circle').forEach(p=>p.style.transform='translate('+dx+'px,'+dy+'px)')
  }
  const reset=(e:PointerEvent)=>{if(e.pointerType!=='touch')eyes.style.opacity='0'}
  window.addEventListener('pointerup',move)
  window.addEventListener('pointermove',move)
  document.addEventListener('pointerleave',reset)
  let frame=0
  function render(){
   frame=0
   const end=gallery?gallery.getBoundingClientRect().top+scrollY:document.body.scrollHeight
   const stops=[0,...entries.map(e=>e.getBoundingClientRect().top+scrollY-innerHeight*.3),end,end+innerWidth]
   let i=0
   while(i<stops.length-2 && scrollY>stops[i+1])i++
   const f=paused?0:i+Math.min(1,Math.max(0,scrollY-stops[i])/Math.max(1,stops[i+1]-stops[i]))
   const at=cameraTrack(f)
   const mobile=innerWidth/innerHeight<.8
   const start=Math.max(0,Math.min(1,(.48-f)/.19))
   const travel=Math.min(1,Math.max(0,(f-.29)/.46),Math.max(0,(4.92-f)/.8))
   const side=innerHeight*at(2)*(1-start*(mobile?.127:.047)-(mobile?.34*travel:0))
   const x=innerWidth*(.5+(at(3)-.5)*(mobile?.48:1))-side*at(0)/1254
   const y=Math.max(innerHeight-side,innerHeight*at(4)-side*at(1)/1254)
   layer.style.transform='translate3d('+x+'px,'+y+'px,0) scale('+side/1254+')'
  }
  function update(){if(!frame)frame=requestAnimationFrame(render)}
  render()
  if(paused) return ()=>{window.removeEventListener('pointerup',move);window.removeEventListener('pointermove',move);document.removeEventListener('pointerleave',reset)}
  window.addEventListener('scroll',update,{passive:true})
  window.addEventListener('resize',update)
  return ()=>{window.removeEventListener('pointerup',move);window.removeEventListener("pointermove",move);document.removeEventListener("pointerleave",reset);cancelAnimationFrame(frame);window.removeEventListener('scroll',update);window.removeEventListener('resize',update)}
 },[paused])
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
