import * as T from 'three'
// Timeline position, focus in portrait pixels, zoom, screen anchor and orbit.
const shots=[
 [0,627,627,1,.5,.5,0,0,0],
 [.303,627,627,1,.5,.5,0,0,0],
 [.484,639,467,1.39,.705,.573,.327,-.082,173],
 [.58,694,453,2.06,.477,.456,.61,-.097,213],
 [.735,757,480,3.18,.316,.424,.795,-.084,208],
 [1.12,757,480,3.18,.316,.424,.795,-.084,208],
 [1.84,765,535,3.57,.333,.437,1.257,.048,196],
 [2.12,765,535,3.57,.333,.437,1.257,.048,196],
 [2.49,645,479,4.25,.331,.5,.043,.053,264],
 [2.86,517,469,3.45,.322,.436,-.741,.348,209],
 [3.12,517,469,3.45,.322,.436,-.741,.348,209],
 [3.87,511,497,3.13,.302,.482,-.808,-.592,201],
 [4.1,511,497,3.13,.302,.482,-.808,-.592,201],
 [4.54,572,489,1.695,.302,.412,-.493,-.259,161],
 [4.92,627,627,1.008,.355,.518,-.073,-.081,0],
 [5.17,627,627,1.008,.355,.518,-.073,-.081,0],
 [6,627,575,1.22,.288,.478,.34,.011,12],
 [7,667,497,1.74,.217,.47,-.323,.074,60]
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

