import * as T from 'three'

// Timeline phase, portrait focus X/Y, zoom, screen X/Y, orbit, pitch, pivot Z,
// followed by portrait viewport zoom and screen X/Y. Angles are in radians.
const shots=[
 [0,627,627,.93,.5,.5,0,0,0, .835,.5,.5],
 [.22,627,627,.96,.544,.502,.06,-.012,35, .855,.55,.51],
 [.49,639,467,1.37,.76,.59,.36,-.082,173, 1.11,.78,.49],
 [.73,713,465,2.36,.477,.48,.68,-.092,213, 1.51,.63,.38],
 [1,757,480,3.22,.31,.427,.873,-.084,208, 1.91,.55,.291],
 [2,765,535,3.62,.345,.424,1.309,.048,196, 2.02,.646,.359],
 [2.5,645,548,4.88,.33,.49,.043,.053,268, 2.44,.50,.47],
 [3,517,469,3.45,.306,.436,-.741,.348,209, 1.97,.409,.267],
 [4,511,497,3.13,.274,.46,-.808,-.592,201, 1.89,.375,.282],
 [4.54,572,489,1.675,.302,.412,-.493,-.259,161, 1.23,.454,.34],
 [5,627,627,.994,.337,.518,-.073,-.081,0, .875,.50,.50],
 [5.52,627,627,1,.348,.516,1.12,-.024,0, .855,.345,.5],
 [6,627,627,.969,.34,.504,Math.PI,0,0, .845,.23,.5],
 [7,627,627,1.16,.14,.47,Math.PI+.33,.04,0, 1.04,.10,.47]
]

// Read layout only on resize or content changes, never inside the render loop.
export function watchStops(set:(positions:number[])=>void){
 const entries=Array.from(document.querySelectorAll('.tl-entry'))
 const gallery=document.querySelector('.wk-gallery')
 function measure(){
  const top=(el:Element)=>el.getBoundingClientRect().top+window.scrollY
  const end=gallery?top(gallery):document.body.scrollHeight
  const range=Math.max(1,Math.min(innerWidth,document.documentElement.scrollHeight-innerHeight-end))
  const portrait=innerWidth<=820 && innerWidth<innerHeight
  const stops=entries.map((el,i)=>{
   // Pull back before the contact panel reaches the eyes on small screens.
   const line=portrait && i===entries.length-1 ? .54 : .30
   return top(el)-innerHeight*line
  })
  set([0,...stops,end,end+range])
 }
 const observer=new ResizeObserver(measure)
 observer.observe(document.body)
 entries.forEach(el=>observer.observe(el))
 window.addEventListener('resize',measure)
 measure()
 return ()=>{
  window.removeEventListener('resize',measure)
  observer.disconnect()
 }
}

// Hold each composition while the reader is on an entry. Ease the travel
// between entries before damping so a fast swipe can't skip a whole orbit.
export function cameraGoal(stops:number[],y:number){
 if(stops.length<2)return 0
 let i=0
 while(i<stops.length-2 && y>=stops[i+1])i++
 const t=(y-stops[i])/Math.max(1,stops[i+1]-stops[i])
 if(i===5)return i+T.MathUtils.smoothstep(t,.28,1)
 if(i===6)return i+T.MathUtils.smoothstep(t,0,1)
 const hold=i===0 ? .295 : .245
 return i+T.MathUtils.smoothstep(t,hold,1-hold)
}

export function framing(f:number,width:number,height:number){
 const at=cameraTrack(f)
 const ratio=width/height
 const portrait=1-T.MathUtils.smoothstep(ratio,.78,1.15)
 const landscape=height<=520 && width>=540 && ratio>=1.25
 const intro=1-T.MathUtils.smoothstep(f,0,.67)
 const zoom=T.MathUtils.lerp(at(2),at(8),portrait)
 let x=T.MathUtils.lerp(at(3),at(9),portrait)
 const y=T.MathUtils.lerp(at(4),at(10),portrait)
 if(landscape)x-=.24*intro
 return {at,zoom:zoom*(1-(landscape ? .105 : 0)*intro),x,y}
}

// Monotone cubic interpolation preserves continuity without overshooting a pose.
export function cameraTrack(f:number){
 let j=0
 while(j<shots.length-2 && f>shots[j+1][0]) j++
 const start=shots[j],end=shots[j+1],span=end[0]-start[0],u=T.MathUtils.clamp((f-start[0])/span,0,1)
 return (col:number)=>{
  const k=col+1
  const value=(n:number)=>(k===3||k===9)?Math.log(shots[n][k]):shots[n][k]
  function slope(n:number){
   if(n===0||n===shots.length-1)return 0
   const a=(value(n)-value(n-1))/(shots[n][0]-shots[n-1][0])
   const b=(value(n+1)-value(n))/(shots[n+1][0]-shots[n][0])
   return a*b<=0?0:2*a*b/(a+b)
  }
  const v=T.MathUtils.lerp(value(j),value(j+1),u*u*(3-2*u))+span*u*(1-u)*((1-u)*slope(j)-u*slope(j+1))
  return (k===3||k===9)?Math.exp(v):v
 }
}

