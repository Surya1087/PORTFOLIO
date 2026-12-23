import { useEffect, useRef } from 'react'

// Coordinates match the 1280 × 800 still rendered from the opening camera.
export default function PortraitFallback() {
  const ref = useRef<SVGSVGElement>(null)
  useEffect(() => {
    const svg = ref.current!
    const pupils = svg.querySelectorAll<SVGGElement>('.pupil')
    function follow(event: PointerEvent) {
      const matrix = svg.getScreenCTM()
      if (!matrix) return
      const pt = new DOMPoint(event.clientX,event.clientY).matrixTransform(matrix.inverse())
      pupils.forEach((pupil,i) => {
        const x = 10 * Math.tanh((pt.x - (i ? 693 : 586)) / 270)
        const y = 4 * Math.tanh((pt.y - 304) / 185)
        pupil.style.transform = 'translate(' + x + 'px,' + y + 'px)'
      })
    }
    function reset() { pupils.forEach(p => {p.style.transform = ''}) }
    const layer=svg.parentElement!
    const motion=matchMedia('(prefers-reduced-motion: reduce)')
    function reframe(){
      const y=window.scrollY/innerHeight
      const t=Math.min(1,Math.max(0,(y-.21)/.88))
      const zoom=motion.matches?1:1+t*(1.24+.25*Math.sin(y*2.2))
      const x=motion.matches?0:Math.sin(Math.PI*t*2)*.105-t*.125
      layer.style.transformOrigin='50% 39%'
      layer.style.transform='translateX('+x*100+'vw) scale('+zoom+')'
    }
    layer.style.transition='transform .24s ease-out'
    reframe()
    window.addEventListener('scroll',reframe,{passive:true})
    window.addEventListener('pointermove',follow)
    window.addEventListener('blur',reset)
    document.addEventListener('pointerleave',reset)
    return () => {
      window.removeEventListener('scroll',reframe)
      window.removeEventListener('pointermove',follow)
      window.removeEventListener('blur',reset)
      document.removeEventListener('pointerleave',reset)
    }
  },[])
  return <svg ref={ref} viewBox="0 0 1280 800" preserveAspectRatio="xMidYMid slice" width="100%" height="100%" aria-hidden="true">
    <defs><radialGradient id="ivory" cy="25%" r="78%"><stop stopColor="#fffbe7"/><stop offset=".68" stopColor="#f2e3ce"/><stop offset="1" stopColor="#b18d73"/></radialGradient></defs>
    {[586,693].map((x,i)=><g key={x} transform={'translate('+x+' '+(i?302:305)+')'}>
      <path d="M-31 2Q-21 -16 0 -16Q21 -16 31 2Q22 15 0 15Q-21 15 -31 2" fill="url(#ivory)"/>
      <g className="pupil" style={{transition:'transform 95ms ease-out'}}>
        <circle r="12.5" fill="#563622"/><circle r="9.1" fill="#161619"/>
        <circle cx="-3" cy="-4" r="2.6" fill="white"/>
      </g>
    </g>)}
  </svg>
}
