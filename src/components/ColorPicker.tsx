import { useEffect, useRef, useState, type PointerEvent, type KeyboardEvent } from 'react'
import { diskToSv, hexToHsv, hsvToHex, hsvToRgb, svToDisk, type HsvColor } from '../utils/colorPicker'
import { getContrastColor } from '../utils/contrast'

interface ColorPickerProps {
  hexColor: string
  onChange: (hexColor: string) => void
}

export function ColorPicker({ hexColor, onChange }: ColorPickerProps) {
  const [lastColor, setLastColor] = useState<HsvColor>(() => hexToHsv(hexColor) ?? { hue: 0, saturation: 1, value: 1 })
  const parsed = hexToHsv(hexColor)
  const color: HsvColor = parsed
    ? { ...parsed, hue: parsed.saturation > 0 ? parsed.hue : lastColor.hue }
    : lastColor
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const activePointer = useRef<number | null>(null)
  const hue = color.hue
  const point = svToDisk(color)
  const hueHex = hsvToHex({ hue, saturation: 1, value: 1 })

  useEffect(() => {
    const next = hexToHsv(hexColor)
    if (next) setLastColor((current) => ({ ...next, hue: next.saturation > 0 ? next.hue : current.hue }))
  }, [hexColor])

  useEffect(() => {
    const context = canvasRef.current?.getContext('2d')
    if (!context) return
    const size = 240
    const image = context.createImageData(size, size)
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const dx = (x + 0.5) / size * 2 - 1
        const dy = (y + 0.5) / size * 2 - 1
        if (dx * dx + dy * dy > 1) continue
        const rgb = hsvToRgb({ hue, ...diskToSv(dx, dy) })
        const offset = (y * size + x) * 4
        image.data.set([...rgb, 255], offset)
      }
    }
    context.putImageData(image, 0, 0)
  }, [hue])

  const update = (next: HsvColor) => {
    setLastColor(next)
    onChange(hsvToHex(next))
  }

  const updatePointer = (event: PointerEvent<HTMLDivElement>, target: 'hue' | 'disk') => {
    const bounds = event.currentTarget.getBoundingClientRect()
    if (!bounds.width || !bounds.height) return
    const x = (event.clientX - bounds.left) / bounds.width * 2 - 1
    const y = (event.clientY - bounds.top) / bounds.height * 2 - 1
    if (target === 'hue') {
      update({ ...color, hue: (Math.atan2(x, -y) * 180 / Math.PI + 360) % 360 })
    } else {
      update({ ...color, ...diskToSv(x, y) })
    }
  }

  const pointerHandlers = (target: 'hue' | 'disk') => ({
    onPointerDown: (event: PointerEvent<HTMLDivElement>) => {
      if (!event.isPrimary || event.button !== 0 || activePointer.current !== null) return
      event.preventDefault()
      event.currentTarget.focus({ preventScroll: true })
      event.currentTarget.setPointerCapture(event.pointerId)
      activePointer.current = event.pointerId
      updatePointer(event, target)
    },
    onPointerMove: (event: PointerEvent<HTMLDivElement>) => {
      if (event.pointerId === activePointer.current) updatePointer(event, target)
    },
    onPointerUp: (event: PointerEvent<HTMLDivElement>) => {
      if (event.pointerId !== activePointer.current) return
      updatePointer(event, target)
      activePointer.current = null
      event.currentTarget.releasePointerCapture(event.pointerId)
    },
    onPointerCancel: () => { activePointer.current = null },
    onLostPointerCapture: () => { activePointer.current = null },
  })

  const hueKeys = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = event.shiftKey ? 10 : 1
    const direction = ['ArrowRight', 'ArrowUp'].includes(event.key) ? 1
      : ['ArrowLeft', 'ArrowDown'].includes(event.key) ? -1 : 0
    if (!direction && event.key !== 'Home' && event.key !== 'End') return
    event.preventDefault()
    update({ ...color, hue: event.key === 'Home' ? 0 : event.key === 'End' ? 359 : (hue + direction * step + 360) % 360 })
  }

  return (
    <div className="circular-picker" id="supply-color-picker">
      <div className="picker-wheel">
        <div
          aria-label="Teinte"
          aria-valuemax={359}
          aria-valuemin={0}
          aria-valuenow={Math.round(hue) % 360}
          aria-valuetext={`${Math.round(hue) % 360} degrés`}
          className="picker-hue"
          onKeyDown={hueKeys}
          role="slider"
          tabIndex={0}
          {...pointerHandlers('hue')}
        >
          <span
            className="picker-marker"
            style={{
              left: `${50 + Math.sin(hue * Math.PI / 180) * 42}%`,
              top: `${50 - Math.cos(hue * Math.PI / 180) * 42}%`,
              backgroundColor: hueHex,
              borderColor: getContrastColor(hueHex),
            }}
          />
        </div>
        <div
          aria-label="Saturation et luminosité"
          aria-describedby="picker-help"
          className="picker-disk"
          onKeyDown={(event) => {
            if (!event.key.startsWith('Arrow')) return
            event.preventDefault()
            const step = event.shiftKey ? 0.1 : 0.01
            update({
              ...color,
              saturation: Math.max(0, Math.min(1, color.saturation + (event.key === 'ArrowRight' ? step : event.key === 'ArrowLeft' ? -step : 0))),
              value: Math.max(0, Math.min(1, color.value + (event.key === 'ArrowUp' ? step : event.key === 'ArrowDown' ? -step : 0))),
            })
          }}
          role="group"
          tabIndex={0}
          {...pointerHandlers('disk')}
        >
          <canvas aria-hidden="true" height={240} ref={canvasRef} width={240} />
          <span
            className="picker-marker"
            style={{
              left: `${(point.x + 1) * 50}%`,
              top: `${(point.y + 1) * 50}%`,
              backgroundColor: hsvToHex(color),
              borderColor: getContrastColor(hsvToHex(color)),
            }}
          />
        </div>
      </div>
      <p id="picker-help">Anneau : teinte. Disque : saturation et luminosité. Utilisez les flèches au clavier.</p>
      <div className="picker-values">
        <label>Saturation
          <input aria-label="Saturation" max={100} min={0} onChange={(event) => update({ ...color, saturation: Number(event.target.value) / 100 })} type="range" value={Math.round(color.saturation * 100)} />
        </label>
        <label>Luminosité
          <input aria-label="Luminosité" max={100} min={0} onChange={(event) => update({ ...color, value: Number(event.target.value) / 100 })} type="range" value={Math.round(color.value * 100)} />
        </label>
      </div>
    </div>
  )
}
