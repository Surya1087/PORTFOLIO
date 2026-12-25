import * as T from 'three'

// Phase, pivot X/Y, desktop zoom and anchor, yaw, pitch, pivot Z,
// portrait zoom and anchor, focus depth, sharp range and blur radius / height.
// The focus travels independently of the orbit pivot, from cheek to mouth
// to the opposite eye. Keep full portraits in focus.
const shots=[
 [0,627,627,.89,.5,.514,0,0,0, .838,.5,.52, 0,140,0],
 [.22,627,627,.94,.54,.51,.06,-.012,35, .86,.61,.51, 0,125,0],
 [.49,639,467,1.31,.747,.59,.36,-.082,173, 1.12,1.115,.49, 62,64,.005],
 [.73,713,465,2.28,.445,.49,.68,-.092,213, 1.99,.716,.42, 22,27,.012],
 [1,757,480,3.16,.265,.467,.94,-.084,208, 2.62,.645,.34, 14,4,.016],
 [1.5,763,510,3.69,.32,.354,1.28,-.012,201, 2.92,.55,.317, 18,8,.015],
 [2,765,535,4.1,.27,.292,1.56,.036,196, 3.32,.38,.216, 17,11,.016],
 [2.5,655,581,9.35,.29,.555,.08,.053,256, 6.22,.385,.657, 6,9,.0165],
 [3,517,469,3.80,.39,.34,-.93,.348,209, 2.89,.655,.283, 7,13,.0155],
 [4,511,497,3.82,.398,.394,-.96,-.67,201, 2.85,.572,.323, 11,10,.017],
 [4.54,572,489,1.739,.302,.412,-.493,-.259,161, 1.46,.39,.391, 47,52,.007],
 [5,627,627,.99,.337,.557,-.073,-.081,0, .845,.5,.526, 0,138,0],
 [5.52,627,627,1,.348,.58,1.285,-.024,0, .855,.22,.54, 0,130,0],
 [6,627,627,.976,.333,.563,Math.PI,0,0, .845,-.07,.535, 0,132,0],
 [7,627,627,1.16,.14,.47,Math.PI+.33,.04,0, 1.04,-.21,.47, 0,120,0]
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
 // On short phones, keep the hair below the two-line header.
 const inset=portrait*intro*(1-T.MathUtils.smoothstep(height,590,750))*.052
 const y=T.MathUtils.lerp(at(4),at(10),portrait)+inset
 if(landscape)x-=.24*intro
 return {at,zoom:zoom*(1-(landscape ? .105 : 0)*intro),x,y,portrait}
}

// The same monotone cubic curve is sampled on every scroll frame. Compute
// slopes and log-space zoom values only once, keeping the exact camera path.
const isZoom=(k:number)=>k===3 || k===9
const values=shots.map(row=>row.map((v,k)=>isZoom(k)?Math.log(v):v))
const slopes=values.map((row,i)=>row.map((v,k)=>{
 if(i===0 || i===values.length-1)return 0
 const a=(v-values[i-1][k])/(row[0]-values[i-1][0])
 const b=(values[i+1][k]-v)/(values[i+1][0]-row[0])
 return a*b<=0?0:2*a*b/(a+b)
}))

export function cameraTrack(f:number){
 let j=0
 while(j<shots.length-2 && f>shots[j+1][0])j++
 const span=shots[j+1][0]-shots[j][0]
 const u=T.MathUtils.clamp((f-shots[j][0])/span,0,1)
 const weight=u*u*(3-2*u),curve=span*u*(1-u)
 return (col:number)=>{
  const k=col+1
  const v=T.MathUtils.lerp(values[j][k],values[j+1][k],weight)
   +curve*((1-u)*slopes[j][k]-u*slopes[j+1][k])
  return isZoom(k)?Math.exp(v):v
 }
}
