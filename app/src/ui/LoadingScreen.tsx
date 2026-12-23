import {useEffect, useState} from 'react'

export default function LoadingScreen({ready}:{ready:boolean}) {
  const [hiding, setHiding]=useState(false)
  const [removed, setRemoved]=useState(false)
  useEffect(()=>{
    const timeout=setTimeout(()=>setHiding(true),ready?120:8000)
    const remove=setTimeout(()=>setRemoved(true),ready?825:8705)
    return ()=>{clearTimeout(timeout); clearTimeout(remove)}
  },[ready])

  if (removed) return null

  const R = 34
  const C = 2 * Math.PI * R
  const offset = C * (1 - (ready?1:.66))

  return (
    <div className={`loading-screen${hiding ? ' is-hidden' : ''}`} aria-hidden="true">
      <div className="loading-ring">
        <svg viewBox="0 0 80 80">
          <circle className="lr-track" cx="40" cy="40" r={R} />
          <circle
            className="lr-arc"
            cx="40"
            cy="40"
            r={R}
            style={{ strokeDasharray: C, strokeDashoffset: offset }}
          />
        </svg>
      </div>
    </div>
  )
}
