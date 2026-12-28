import { ArrowLeft, Check, Search } from 'lucide-react'
import { useLayoutEffect, useRef, useState } from 'react'

interface BrandSelectionViewProps {
  brands: string[]
  selected: string
  onCancel: () => void
  onSelect: (selection: string) => void
}

export function BrandSelectionView({ brands, selected, onCancel, onSelect }: BrandSelectionViewProps) {
  const [query, setQuery] = useState('')
  const backRef = useRef<HTMLButtonElement>(null)
  const normalize = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[’‘]/g, "'").toLocaleLowerCase('fr')
  const filtered = brands.filter((brand) => normalize(brand).includes(normalize(query.trim())))

  useLayoutEffect(() => {
    backRef.current?.focus({ preventScroll: true })
  }, [])

  return (
    <section aria-labelledby="brand-selection-title" className="brand-selection-view" id="brand-selection-view">
      <div className="sheet-heading">
        <button className="color-selection-back" onClick={onCancel} ref={backRef} type="button">
          <ArrowLeft aria-hidden="true" size={20} />
          Retour
        </button>
        <h2 id="brand-selection-title">Choisir une marque</h2>
      </div>
      <div className="brand-search-wrap">
        <Search aria-hidden="true" size={20} />
        <input
          aria-label="Rechercher une marque"
          autoComplete="off"
          className="brand-search"
          id="brand-search"
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Rechercher une marque"
          type="search"
          value={query}
        />
      </div>
      <div aria-label="Marques disponibles" className="brand-list" role="group">
        {filtered.map((brand) => (
          <button
            aria-pressed={selected === `brand:${brand}`}
            className="brand-option"
            key={brand}
            onClick={() => onSelect(`brand:${brand}`)}
            type="button"
          >
            <span>{brand}</span>
            {selected === `brand:${brand}` && <Check aria-hidden="true" size={20} />}
          </button>
        ))}
        {filtered.length === 0 && <p className="brand-no-results">Aucune marque trouvée.</p>}
        <button aria-pressed={selected === 'other'} className="brand-option brand-option-other" onClick={() => onSelect('other')} type="button">
          <span>Autre marque…</span>
          {selected === 'other' && <Check aria-hidden="true" size={20} />}
        </button>
      </div>
    </section>
  )
}
