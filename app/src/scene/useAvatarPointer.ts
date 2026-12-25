import { useEffect, useRef } from 'react'

type Position = {
  x: number
  y: number
  active: boolean
  onChange?: () => void
}

export type AvatarPointer = { current: Position }

// Listen before the GLB finishes loading so the first cursor position is kept.
export function useAvatarPointer(): AvatarPointer {
  const pointer = useRef<Position>({ x: 0, y: 0, active: false })
  useEffect(() => {
    const point = pointer.current
    function update(e: PointerEvent) {
      // A swipe scrolls the page. Only a completed tap directs the eyes.
      if (e.pointerType === 'touch' ? e.type !== 'pointerup' : e.type !== 'pointermove') return
      point.active = true
      point.x = e.clientX
      point.y = e.clientY
      point.onChange?.()
    }
    function reset(e: Event) {
      if (e instanceof PointerEvent && e.pointerType === 'touch') return
      point.active = false
      point.onChange?.()
    }
    const options = { capture: true, passive: true }
    window.addEventListener('pointermove', update, options)
    window.addEventListener('pointerup', update, options)
    window.addEventListener('blur', reset)
    document.addEventListener('pointerleave', reset)
    return () => {
      window.removeEventListener('pointermove', update, true)
      window.removeEventListener('pointerup', update, true)
      window.removeEventListener('blur', reset)
      document.removeEventListener('pointerleave', reset)
    }
  }, [])
  return pointer
}
