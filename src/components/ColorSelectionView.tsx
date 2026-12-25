import { ArrowLeft } from 'lucide-react'
import { useLayoutEffect, useRef, useState, type FormEvent } from 'react'
import { normalizePickerHex } from '../utils/colorPicker'
import { ColorPicker } from './ColorPicker'

interface ColorSelectionViewProps {
  hexColor: string
  onCancel: () => void
  onConfirm: (hexColor: string) => void
}

export function ColorSelectionView({ hexColor, onCancel, onConfirm }: ColorSelectionViewProps) {
  const [{ draftColor, previewColor }, setSelection] = useState(() => {
    const color = normalizePickerHex(hexColor) ?? '#418182'
    return { draftColor: color, previewColor: color }
  })
  const returnRef = useRef<HTMLButtonElement>(null)
  const normalized = normalizePickerHex(draftColor)

  const changeColor = (value: string) => {
    setSelection((current) => ({
      draftColor: value,
      previewColor: normalizePickerHex(value) ?? current.previewColor,
    }))
  }

  useLayoutEffect(() => {
    returnRef.current?.focus({ preventScroll: true })
  }, [])

  const confirm = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (normalized) onConfirm(normalized)
  }

  return (
    <section aria-labelledby="color-selection-title" className="color-selection-view" id="color-selection-view">
      <div className="sheet-heading">
        <button className="color-selection-back" onClick={onCancel} ref={returnRef} type="button">
          <ArrowLeft aria-hidden="true" size={20} />
          Retour
        </button>
        <h2 id="color-selection-title">Identifier la couleur</h2>
      </div>
      <form onSubmit={confirm}>
        <div
          aria-label={`Aperçu de la couleur ${previewColor}`}
          className="color-selection-preview"
          role="img"
          style={{ backgroundColor: previewColor }}
        />
        <ColorPicker hexColor={previewColor} onChange={changeColor} />
        <label htmlFor="supply-hex">Code couleur HEX</label>
        <input
          aria-invalid={!normalized}
          autoCapitalize="characters"
          id="supply-hex"
          maxLength={7}
          onChange={(event) => changeColor(event.target.value)}
          placeholder="#RRGGBB"
          required
          spellCheck={false}
          value={draftColor}
        />
        <button className="sheet-submit color-selection-submit" disabled={!normalized} type="submit">Valider</button>
      </form>
    </section>
  )
}
