import { motion } from 'framer-motion'
import { Check, ChevronRight, PaintBucket, X } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import { getBrandOptions } from '../data/brands'
import type { ArtSupply } from '../types/artSupply'
import { getContrastColor } from '../utils/contrast'
import { WearControl } from './WearControl'
import { ColorSelectionView } from './ColorSelectionView'
import { BrandSelectionView } from './BrandSelectionView'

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
  const [brandSelection, setBrandSelection] = useState(supply?.brand.trim() ? `brand:${supply.brand.trim()}` : '')
  const [otherBrand, setOtherBrand] = useState('')
  const [reference, setReference] = useState(supply?.reference ?? '')
  const [hexColor, setHexColor] = useState(supply?.hexColor ?? '')
  const [wearLevel, setWearLevel] = useState(supply?.wearLevel ?? 100)
  const [notes, setNotes] = useState(supply?.notes ?? '')
  const [view, setView] = useState<'form' | 'color' | 'brand'>('form')
  const sheetRef = useRef<HTMLDivElement>(null)
  const contentRef = useRef<HTMLDivElement>(null)
  const colorButtonRef = useRef<HTMLButtonElement>(null)
  const brandButtonRef = useRef<HTMLButtonElement>(null)
  const formScroll = useRef(0)
  const previousView = useRef(view)
  const brandOptions = getBrandOptions(brands, supply?.brand)
  const brand = brandSelection === 'other' ? otherBrand : brandSelection.slice('brand:'.length)
  const colorValid = /^#[\da-f]{6}$/i.test(hexColor)
  const valid = Boolean(name.trim() && brand.trim() && colorValid)

  useLayoutEffect(() => {
    const active = document.activeElement
    if (active instanceof HTMLElement && active.matches('input, textarea, [contenteditable="true"]')) {
      active.blur()
    }
  }, [])

  useEffect(() => {
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previousOverflow
      if (returnFocus?.isConnected) returnFocus.focus({ preventScroll: true })
    }
  }, [returnFocus])

  useLayoutEffect(() => {
    if (contentRef.current) contentRef.current.scrollTop = view === 'form' ? formScroll.current : 0
    if (view === 'form' && previousView.current !== 'form') {
      const trigger = previousView.current === 'color' ? colorButtonRef : brandButtonRef
      trigger.current?.focus({ preventScroll: true })
    }
    previousView.current = view
  }, [view])

  const openView = (next: 'color' | 'brand') => {
    formScroll.current = contentRef.current?.scrollTop ?? 0
    setView(next)
  }

  const dismissView = () => {
    if (view !== 'form') setView('form')
    else onClose()
  }

  const handleKeys = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault()
      dismissView()
    }
    if (event.key !== 'Tab') return
    const focusable = sheetRef.current?.querySelectorAll<HTMLElement>(
      'button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex="0"]',
    )
    const visible = [...(focusable ?? [])].filter((element) => !element.closest('[hidden]'))
    if (!visible.length) return
    const first = visible[0]
    const last = visible[visible.length - 1]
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
      onClick={dismissView}
    >
      <motion.div
        animate={{ y: 0 }}
        aria-labelledby={view === 'color' ? 'color-selection-title' : view === 'brand' ? 'brand-selection-title' : 'supply-form-title'}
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
            if (info.offset.y > 80 || info.velocity.y > 500) dismissView()
          }}
        >
          <span />
        </motion.div>
        <div className="sheet-content" ref={contentRef}>
          <div hidden={view !== 'form'}>
            <div className="sheet-heading">
              <h2 id="supply-form-title">{supply ? 'Modifier une couleur' : 'Ajouter une couleur'}</h2>
              <button aria-label="Fermer" className="sheet-close" onClick={onClose} type="button">
                <X aria-hidden="true" size={22} />
              </button>
            </div>
            <form onSubmit={submit}>
              <label htmlFor="supply-name">Nom de la couleur</label>
              <input id="supply-name" onChange={(event) => setName(event.target.value)} placeholder="Ex : Lemon Green" required value={name} />

              <span className="sheet-label" id="supply-brand-label">Marque</span>
              <button
                aria-controls="brand-selection-view"
                aria-expanded={view === 'brand'}
                aria-labelledby="supply-brand-label supply-brand-value"
                className={`brand-select${brandSelection ? '' : ' is-placeholder'}`}
                id="supply-brand"
                onClick={() => openView('brand')}
                ref={brandButtonRef}
                type="button"
              >
                <span id="supply-brand-value">{brandSelection === 'other' ? 'Autre marque…' : brand || 'Choisir une marque'}</span>
                <ChevronRight aria-hidden="true" size={20} />
              </button>
              {brandSelection === 'other' && (
                <>
                  <label htmlFor="supply-other-brand">Nom de la marque</label>
                  <input id="supply-other-brand" onChange={(event) => setOtherBrand(event.target.value)} placeholder="Saisir une marque" required value={otherBrand} />
                </>
              )}

              <label htmlFor="supply-reference">Référence <span>(facultatif)</span></label>
              <input id="supply-reference" onChange={(event) => setReference(event.target.value)} placeholder="Ex : 089797.098" value={reference} />

              <span className="sheet-label">Niveau d’usure</span>
              <WearControl onChange={setWearLevel} value={wearLevel} />

              <button
                aria-controls="color-selection-view"
                aria-expanded={view === 'color'}
                className="sheet-color"
                onClick={() => openView('color')}
                ref={colorButtonRef}
                style={colorValid ? { backgroundColor: hexColor, color: getContrastColor(hexColor) } : undefined}
                type="button"
              >
                {colorValid ? (supply ? 'Modifier la couleur' : 'Couleur identifiée') : 'Identifier la couleur'}
                {colorValid ? <Check aria-hidden="true" size={21} /> : <PaintBucket aria-hidden="true" size={21} />}
              </button>
              <label htmlFor="supply-notes">Notes <span>(facultatif)</span></label>
              <textarea id="supply-notes" onChange={(event) => setNotes(event.target.value)} placeholder="Texture, usage…" rows={3} value={notes} />
              <button className="sheet-submit" disabled={!valid} type="submit">
                {supply ? 'Enregistrer' : 'Ajouter'}
              </button>
            </form>
          </div>
          {view === 'color' && (
            <ColorSelectionView
              hexColor={hexColor}
              onCancel={() => setView('form')}
              onConfirm={(color) => {
                setHexColor(color)
                setView('form')
              }}
            />
          )}
          {view === 'brand' && (
            <BrandSelectionView
              brands={brandOptions}
              onCancel={() => setView('form')}
              onSelect={(selection) => {
                setBrandSelection(selection)
                setView('form')
              }}
              selected={brandSelection}
            />
          )}
        </div>
      </motion.div>
    </motion.div>
  )
}
