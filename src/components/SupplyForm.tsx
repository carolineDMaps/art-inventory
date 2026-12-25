import { motion } from 'framer-motion'
import { Check, PaintBucket, X } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import type { ArtSupply } from '../types/artSupply'
import { getContrastColor } from '../utils/contrast'
import { WearControl } from './WearControl'
import { ColorPicker } from './ColorPicker'

export type SupplyFields = Pick<ArtSupply, 'name' | 'brand' | 'reference' | 'hexColor' | 'wearLevel' | 'notes'>

interface SupplyFormProps {
  supply?: ArtSupply
  brands: string[]
  returnFocus: HTMLElement | null
  onClose: () => void
  onSave: (fields: SupplyFields) => void
}

export function SupplyForm({ supply, brands, onClose, onSave, returnFocus }: SupplyFormProps) {
  const [name, setName] = useState(supply?.name ?? '')
  const [brand, setBrand] = useState(supply?.brand ?? '')
  const [reference, setReference] = useState(supply?.reference ?? '')
  const [hexColor, setHexColor] = useState(supply?.hexColor ?? '')
  const [wearLevel, setWearLevel] = useState(supply?.wearLevel ?? 100)
  const [notes, setNotes] = useState(supply?.notes ?? '')
  const [pickerOpen, setPickerOpen] = useState(false)
  const sheetRef = useRef<HTMLDivElement>(null)
  const colorValid = /^#[\da-f]{6}$/i.test(hexColor)
  const valid = Boolean(name.trim() && brand.trim() && colorValid)

  useEffect(() => {
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    sheetRef.current?.querySelector<HTMLInputElement>('#supply-name')?.focus()
    return () => {
      document.body.style.overflow = previousOverflow
      if (returnFocus?.isConnected) returnFocus.focus({ preventScroll: true })
    }
  }, [returnFocus])

  const handleKeys = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault()
      onClose()
    }
    if (event.key !== 'Tab') return
    const focusable = sheetRef.current?.querySelectorAll<HTMLElement>(
      'button:not(:disabled), input:not(:disabled), textarea:not(:disabled), [tabindex="0"]',
    )
    if (!focusable?.length) return
    const first = focusable[0]
    const last = focusable[focusable.length - 1]
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault()
      first.focus()
    }
  }

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!valid) return
    onSave({
      name: name.trim(),
      brand: brand.trim(),
      reference: reference.trim() || undefined,
      hexColor: hexColor.toUpperCase(),
      wearLevel,
      notes: notes.trim() || undefined,
    })
  }

  return (
    <motion.div
      animate={{ opacity: 1 }}
      className="sheet-overlay"
      exit={{ opacity: 0 }}
      initial={{ opacity: 0 }}
      onClick={onClose}
    >
      <motion.div
        animate={{ y: 0 }}
        aria-labelledby="supply-form-title"
        aria-modal="true"
        className="supply-sheet"
        exit={{ y: '100%' }}
        initial={{ y: '100%' }}
        onClick={(event) => event.stopPropagation()}
        onKeyDown={handleKeys}
        ref={sheetRef}
        role="dialog"
        transition={{ type: 'spring', stiffness: 350, damping: 36 }}
      >
        <motion.div
          className="sheet-drag-handle"
          drag="y"
          dragConstraints={{ top: 0, bottom: 0 }}
          dragElastic={{ top: 0, bottom: 0.3 }}
          onDragEnd={(_, info) => {
            if (info.offset.y > 80 || info.velocity.y > 500) onClose()
          }}
        >
          <span />
        </motion.div>
        <div className="sheet-content">
          <div className="sheet-heading">
            <h2 id="supply-form-title">{supply ? 'Modifier une couleur' : 'Ajouter une couleur'}</h2>
            <button aria-label="Fermer" className="sheet-close" onClick={onClose} type="button">
              <X aria-hidden="true" size={22} />
            </button>
          </div>
          <form onSubmit={submit}>
            <label htmlFor="supply-name">Nom de la couleur</label>
            <input id="supply-name" onChange={(event) => setName(event.target.value)} placeholder="Ex : Lemon Green" required value={name} />

            <label htmlFor="supply-brand">Marque</label>
            <input id="supply-brand" list="supply-brands" onChange={(event) => setBrand(event.target.value)} placeholder="Ex : Caran d’Ache" required value={brand} />
            <datalist id="supply-brands">
              {brands.map((item) => <option key={item} value={item} />)}
            </datalist>

            <label htmlFor="supply-reference">Référence <span>(facultatif)</span></label>
            <input id="supply-reference" onChange={(event) => setReference(event.target.value)} placeholder="Ex : 089797.098" value={reference} />

            <span className="sheet-label">Niveau d’usure</span>
            <WearControl onChange={setWearLevel} value={wearLevel} />

            <button
              aria-controls="supply-color-picker"
              aria-expanded={pickerOpen}
              className="sheet-color"
              onClick={() => setPickerOpen(!pickerOpen)}
              style={colorValid ? { backgroundColor: hexColor, color: getContrastColor(hexColor) } : undefined}
              type="button"
            >
                {colorValid ? (supply ? 'Modifier la couleur' : 'Couleur identifiée') : 'Identifier la couleur'}
                {colorValid ? <Check aria-hidden="true" size={21} /> : <PaintBucket aria-hidden="true" size={21} />}
            </button>
            {pickerOpen && <ColorPicker hexColor={hexColor} onChange={setHexColor} />}
            <label htmlFor="supply-hex">Code couleur HEX</label>
            <input
              aria-describedby="supply-hex-help"
              aria-invalid={hexColor !== '' && !colorValid}
              autoCapitalize="characters"
              id="supply-hex"
              maxLength={7}
              onChange={(event) => setHexColor(event.target.value)}
              placeholder="#RRGGBB"
              required
              spellCheck={false}
              value={hexColor}
            />
            <small id="supply-hex-help">Format : # suivi de 6 caractères hexadécimaux.</small>

            <label htmlFor="supply-notes">Notes <span>(facultatif)</span></label>
            <textarea id="supply-notes" onChange={(event) => setNotes(event.target.value)} placeholder="Texture, usage…" rows={3} value={notes} />
            <button className="sheet-submit" disabled={!valid} type="submit">
              {supply ? 'Enregistrer' : 'Ajouter'}
            </button>
          </form>
        </div>
      </motion.div>
    </motion.div>
  )
}
