import { ArrowLeft } from 'lucide-react'
import pastelsSvg from '../assets/Illustration_pastel_Detailpage_white.svg?raw'
import type { ArtSupply } from '../types/artSupply'
import { getContrastColor } from '../utils/contrast'

interface SupplyDetailProps {
  supply: ArtSupply
  onBack: () => void
}

export function SupplyDetail({ supply, onBack }: SupplyDetailProps) {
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
            <ArrowLeft aria-hidden="true" size={25} strokeWidth={1.8} />
          </button>
          <button
            aria-label="Modifier la couleur (bientôt disponible)"
            className="detail-edit"
            disabled
            title="La modification sera disponible prochainement"
            type="button"
          >
            Modifier · bientôt
          </button>
        </header>

        <section className="detail-information">
          <p className="detail-medium">{supply.medium}</p>
          <h1>{supply.name}</h1>
          <p className="detail-metadata">{metadata}</p>
          <p className="detail-wear">
            <span>Restant</span>
            <strong>{supply.wearLevel}%</strong>
          </p>
          {supply.notes && (
            <div className="detail-notes">
              <h2>Notes</h2>
              <p>{supply.notes}</p>
            </div>
          )}
        </section>

        <div
          aria-hidden="true"
          className="detail-illustration"
          dangerouslySetInnerHTML={{ __html: pastelsSvg }}
        />
      </div>
    </main>
  )
}
