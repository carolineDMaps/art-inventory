import { ArrowLeft, ArrowRight, SquarePen } from 'lucide-react'
import pastelsSvg from '../assets/Illustration_pastel_Detailpage_white.svg?raw'
import type { ArtSupply } from '../types/artSupply'
import { getContrastColor } from '../utils/contrast'
import { WearControl } from './WearControl'

interface SupplyDetailProps {
  supply: ArtSupply
  onBack: () => void
  onWearChange: (value: number) => void
  onEdit: (trigger: HTMLButtonElement) => void
  onPrevious?: () => void
  onNext?: () => void
}

export function SupplyDetail({ supply, onBack, onEdit, onWearChange, onPrevious, onNext }: SupplyDetailProps) {
  const metadata = [supply.brand, supply.reference].filter(Boolean).join(' · ')

  return (
    <main
      className="detail-page"
      style={{ backgroundColor: supply.hexColor, color: getContrastColor(supply.hexColor) }}
    >
      <div className="detail-content">
        <header className="detail-header">
          <button
            aria-label="Retour à l’inventaire"
            className="detail-back"
            onClick={onBack}
            type="button"
          >
            <ArrowLeft aria-hidden="true" size={28} strokeWidth={1.8} />
          </button>
          <button
            aria-label="Modifier la couleur"
            className="detail-edit"
            onClick={(event) => onEdit(event.currentTarget)}
            type="button"
          >
            <SquarePen aria-hidden="true" size={18} strokeWidth={1.8} />
            Modifier
          </button>
        </header>

        <section className="detail-information">
          <h1>{supply.name}</h1>
          <p className="detail-metadata">{metadata}</p>
          <p className="detail-medium">{supply.medium}</p>
          {supply.notes && (
            <div className="detail-notes">
              <h2>Notes</h2>
              <p>{supply.notes}</p>
            </div>
          )}
        </section>

        <WearControl key={supply.id} onChange={onWearChange} value={supply.wearLevel} />

        <div
          aria-hidden="true"
          className="detail-illustration"
          dangerouslySetInnerHTML={{ __html: pastelsSvg }}
        />
        <nav aria-label="Navigation entre les couleurs" className="detail-navigation">
          <button aria-label="Couleur précédente" disabled={!onPrevious} onClick={onPrevious} type="button">
            <ArrowLeft aria-hidden="true" size={22} strokeWidth={1.6} />
          </button>
          <button aria-label="Couleur suivante" disabled={!onNext} onClick={onNext} type="button">
            <ArrowRight aria-hidden="true" size={22} strokeWidth={1.6} />
          </button>
        </nav>
      </div>
    </main>
  )
}
