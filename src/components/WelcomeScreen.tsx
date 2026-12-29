import { AnimatePresence, motion } from 'framer-motion'
import { Menu, Plus } from 'lucide-react'
import { useState } from 'react'
import twoPastelsSvg from '../assets/Illustration_two-pastels.svg?raw'
import { mockSupplies } from '../data/mockSupplies'
import { getContrastColor } from '../utils/contrast'
import { EditorialTitle } from './EditorialTitle'

const SHOWCASE = [
  { id: 'pastel-indian-red', className: 'welcome-card-back', rotate: 24 },
  { id: 'pastel-light-pink', className: 'welcome-card-middle', rotate: 12 },
  { id: 'pastel-velvet-purple', className: 'welcome-card-front', rotate: 0 },
]

const showcaseCards = SHOWCASE.flatMap((card) => {
  const supply = mockSupplies.find(({ id }) => id === card.id)
  return supply ? [{ ...card, supply }] : []
})

interface WelcomeScreenProps {
  onAddFirstColor: (trigger: HTMLButtonElement) => void
  onExploreInventory: () => void
  onExportInventory: () => void
  onImportInventory: () => void
  onLoadSamples?: () => void
}

export function WelcomeScreen({
  onAddFirstColor,
  onExploreInventory,
  onExportInventory,
  onImportInventory,
  onLoadSamples,
}: WelcomeScreenProps) {
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <main className="home-page welcome-page">
      <div className="home-content">
        <header className="editorial-header">
          <div className="masthead-menu">
            <div className="popover-anchor">
              <button
                aria-expanded={menuOpen}
                aria-label="Ouvrir le menu"
                className="toolbar-icon-button"
                onClick={() => setMenuOpen(!menuOpen)}
                type="button"
              >
                <Menu aria-hidden="true" size={28} strokeWidth={2.5} />
              </button>
              <AnimatePresence>
                {menuOpen && (
                  <motion.div
                    animate={{ opacity: 1, y: 0 }}
                    className="toolbar-popover menu-popover"
                    exit={{ opacity: 0, y: -4 }}
                    initial={{ opacity: 0, y: -4 }}
                    role="menu"
                    transition={{ duration: 0.16 }}
                  >
                    <button
                      className="popover-item"
                      onClick={onExploreInventory}
                      role="menuitem"
                      type="button"
                    >
                      Inventaire
                    </button>
                    <button
                      aria-current="page"
                      className="popover-item is-selected"
                      onClick={() => setMenuOpen(false)}
                      role="menuitem"
                      type="button"
                    >
                      Welcome screen
                    </button>
                    {onLoadSamples && (
                      <button
                        className="popover-item"
                        onClick={onLoadSamples}
                        role="menuitem"
                        type="button"
                      >
                        Charger 8 pastels d’exemple
                      </button>
                    )}
                    <div aria-hidden="true" className="popover-divider" />
                    <button
                      className="popover-item"
                      onClick={() => {
                        setMenuOpen(false)
                        onExportInventory()
                      }}
                      role="menuitem"
                      type="button"
                    >
                      Exporter en JSON
                    </button>
                    <button
                      className="popover-item"
                      onClick={() => {
                        setMenuOpen(false)
                        onImportInventory()
                      }}
                      role="menuitem"
                      type="button"
                    >
                      Importer un JSON
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
          <EditorialTitle />
        </header>

        <p className="welcome-tagline">
          L’appli qui t’aide à y voir plus clair
          <br />
          dans ton matériel !
          <br />
          On commence par les pastels à l’huile
        </p>

        <div aria-hidden="true" className="welcome-illustration">
          <span
            className="welcome-pastels"
            dangerouslySetInnerHTML={{ __html: twoPastelsSvg }}
          />
          {showcaseCards.map(({ className, rotate, supply }, index) => {
            const metadata = [supply.brand, supply.reference, `${supply.wearLevel}%`]
              .filter(Boolean)
              .join(' · ')

            return (
              <motion.div
                animate={{ opacity: 1, rotate, y: 0 }}
                className={`welcome-card ${className}`}
                initial={{ opacity: 0, rotate: rotate + 4, y: 18 }}
                key={supply.id}
                style={{
                  backgroundColor: supply.hexColor,
                  color: getContrastColor(supply.hexColor),
                }}
                transition={{ type: 'spring', stiffness: 220, damping: 22, delay: 0.08 * index }}
              >
                <span className="welcome-card-name">{supply.name}</span>
                <span className="welcome-card-meta">{metadata}</span>
              </motion.div>
            )
          })}
        </div>
      </div>

      <div className="welcome-cta-bar">
        <button className="welcome-cta" onClick={(event) => onAddFirstColor(event.currentTarget)} type="button">
          <Plus aria-hidden="true" size={22} strokeWidth={1.8} />
          Ajouter ma 1ère couleur
        </button>
      </div>
    </main>
  )
}
