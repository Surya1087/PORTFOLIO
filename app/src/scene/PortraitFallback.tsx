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
        const x = 13 * Math.tanh((pt.x - (i ? 695 : 583)) / 270)
        const y = 7 * Math.tanh((pt.y - 293) / 185)
        pupil.style.transform = 'translate(' + x + 'px,' + y + 'px)'
      })
    }
    function reset() { pupils.forEach(p => {p.style.transform = ''}) }
    window.addEventListener('pointermove',follow)
    window.addEventListener('blur',reset)
    document.addEventListener('pointerleave',reset)
    return () => {
      window.removeEventListener('pointermove',follow)
      window.removeEventListener('blur',reset)
      document.removeEventListener('pointerleave',reset)
    }
  },[])
  return <svg ref={ref} viewBox="0 0 1280 800" preserveAspectRatio="xMidYMid slice" width="100%" height="100%" aria-hidden="true">
    <defs><radialGradient id="ivory" cy="25%" r="78%"><stop stopColor="#fffbe7"/><stop offset=".68" stopColor="#f2e3ce"/><stop offset="1" stopColor="#b18d73"/></radialGradient></defs>
    {[583,695].map((x,i)=><g key={x} transform={'translate('+x+' '+(i?293:297)+')'}>
      <ellipse rx="29" ry="22" fill="url(#ivory)"/>
      <g className="pupil" style={{transition:'transform 95ms ease-out'}}>
        <circle r="13.6" fill="#563622"/><circle r="9.1" fill="#161619"/>
        <circle cx="-3" cy="-4" r="2.6" fill="white"/>
      </g>
    </g>)}
  </svg>
}
