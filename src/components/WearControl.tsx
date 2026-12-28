import { useRef, type CSSProperties, type PointerEvent } from 'react'

interface WearControlProps {
  value: number
  onChange: (value: number) => void
}

export function WearControl({ value, onChange }: WearControlProps) {
  const gesture = useRef<{ pointerId: number; startX: number; startValue: number; width: number; moved: boolean } | null>(null)

  const updateValue = (next: number) => onChange(Math.max(0, Math.min(100, Math.round(next))))

  const handlePointerDown = (event: PointerEvent<HTMLInputElement>) => {
    if (!event.isPrimary || event.button !== 0) return
    event.preventDefault()
    event.currentTarget.focus()
    event.currentTarget.setPointerCapture(event.pointerId)
    gesture.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startValue: value,
      width: event.currentTarget.getBoundingClientRect().width,
      moved: false,
    }
  }

  const handlePointerMove = (event: PointerEvent<HTMLInputElement>) => {
    const active = gesture.current
    if (!active || active.pointerId !== event.pointerId || active.width <= 0) return
    const distance = event.clientX - active.startX
    if (Math.abs(distance) >= 5) active.moved = true
    if (active.moved) updateValue(active.startValue + (distance / active.width) * 100)
  }

  const handlePointerUp = (event: PointerEvent<HTMLInputElement>) => {
    const active = gesture.current
    if (!active || active.pointerId !== event.pointerId) return
    if (!active.moved) {
      const bounds = event.currentTarget.getBoundingClientRect()
      updateValue(active.startValue + (event.clientX < bounds.left + bounds.width / 2 ? -10 : 10))
    } else {
      handlePointerMove(event)
    }
    gesture.current = null
  }

  return (
    <div className="detail-wear" style={{ '--wear-level': `${value}%` } as CSSProperties}>
      <span aria-hidden="true" className="detail-wear-arrows">‹‹‹</span>
      <span aria-hidden="true" className="detail-wear-value">{value}%</span>
      <input
        aria-label="Pourcentage restant"
        aria-valuetext={`${value} % restant`}
        max="100"
        min="0"
        onChange={(event) => updateValue(Number(event.target.value))}
        onPointerCancel={() => { gesture.current = null }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        type="range"
        value={value}
      />
    </div>
  )
}
