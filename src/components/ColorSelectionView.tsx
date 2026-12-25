import { ArrowLeft } from 'lucide-react'
import { useLayoutEffect, useRef, useState, type FormEvent } from 'react'
import { ColorPicker } from './ColorPicker'

interface ColorSelectionViewProps {
  hexColor: string
  onCancel: () => void
  onConfirm: (hexColor: string) => void
}

export function ColorSelectionView({ hexColor, onCancel, onConfirm }: ColorSelectionViewProps) {
  const [draftColor, setDraftColor] = useState(hexColor || '#FF0000')
  const returnRef = useRef<HTMLButtonElement>(null)
  const valid = /^#[\da-f]{6}$/i.test(draftColor)

  useLayoutEffect(() => {
    returnRef.current?.focus({ preventScroll: true })
  }, [])

  const confirm = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (valid) onConfirm(draftColor.toUpperCase())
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
        <ColorPicker hexColor={draftColor} onChange={setDraftColor} />
        <label htmlFor="supply-hex">Code couleur HEX</label>
        <input
          aria-describedby="supply-hex-help"
          aria-invalid={!valid}
          autoCapitalize="characters"
          id="supply-hex"
          maxLength={7}
          onChange={(event) => setDraftColor(event.target.value)}
          placeholder="#RRGGBB"
          required
          spellCheck={false}
          value={draftColor}
        />
        <small id="supply-hex-help">Format : # suivi de 6 caractères hexadécimaux.</small>
        <button className="sheet-submit color-selection-submit" disabled={!valid} type="submit">Valider</button>
      </form>
    </section>
  )
}
