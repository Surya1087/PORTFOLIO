import * as T from 'three'
// Timeline position, focus in portrait pixels, zoom, screen anchor and orbit.
const shots=[
 [0,627,627,1,.5,.5,0,0],
 [.29,627,627,1,.5,.5,0,0],
 [.485,627,431,1.455,.752,.574,.114,-.026],
 [.58,677,430,2.38,.503,.47,.187,-.03],
 [.735,736,437,3.04,.319,.406,.246,-.047],
 [1.12,736,437,3.04,.319,.406,.246,-.047],
 [1.86,771,504,3.44,.313,.49,.329,.027],
 [2.12,771,504,3.44,.313,.49,.329,.027],
 [2.49,635,455,3.72,.393,.483,0,.042],
 [2.86,531,443,3.34,.318,.433,-.23,.142],
 [3.12,531,443,3.34,.318,.433,-.23,.142],
 [3.85,507,499,2.91,.29,.43,-.28,-.176],
 [4.1,507,499,2.91,.29,.43,-.28,-.176],
 [4.54,583,476,1.65,.27,.436,-.154,-.088],
 [4.91,627,627,1.04,.328,.508,-.027,0],
 [5.17,627,627,1.04,.328,.508,-.027,0],
 [6,627,575,1.22,.288,.478,.08,0],
 [7,667,497,1.74,.217,.47,-.08,0]
]
// Monotone cubic interpolation preserves continuity without overshooting a pose.
export function cameraTrack(f:number){
 let j=0
 while(j<shots.length-2 && f>shots[j+1][0]) j++
 const start=shots[j],end=shots[j+1],span=end[0]-start[0],u=T.MathUtils.clamp((f-start[0])/span,0,1)
 return (col:number)=>{
  const k=col+1
  const value=(n:number)=>k===3?Math.log(shots[n][k]):shots[n][k]
  function slope(n:number){
   if(n===0||n===shots.length-1)return 0
   const a=(value(n)-value(n-1))/(shots[n][0]-shots[n-1][0])
   const b=(value(n+1)-value(n))/(shots[n+1][0]-shots[n][0])
   return a*b<=0?0:2*a*b/(a+b)
  }
  const v=T.MathUtils.lerp(value(j),value(j+1),u*u*(3-2*u))+span*u*(1-u)*((1-u)*slope(j)-u*slope(j+1))
  return k===3?Math.exp(v):v
 }
}

