import { AnimatePresence, motion } from 'framer-motion'
import {
  Grid2X2,
  List,
  Menu,
  Plus,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react'
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { EditorialTitle } from './components/EditorialTitle'
import { SupplyDetail } from './components/SupplyDetail'
import { WelcomeScreen } from './components/WelcomeScreen'
import { mockSupplies } from './data/mockSupplies'
import { useInventory } from './hooks/useInventory'
import { useWelcomeScreen } from './hooks/useWelcomeScreen'
import { getContrastColor } from './utils/contrast'
import { filterSupplies } from './utils/filterSupplies'
import { sortByNuance } from './utils/sortByNuance'

type ViewMode = 'list' | 'grid'
type OpenPopover = 'menu' | 'display' | null

function App() {
  const { supplies, setSupplies } = useInventory()
  const welcome = useWelcomeScreen()
  const [welcomeRequested, setWelcomeRequested] = useState(false)
  const [viewMode, setViewMode] = useState<ViewMode>('list')
  const [searchOpen, setSearchOpen] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const [openPopover, setOpenPopover] = useState<OpenPopover>(null)
  const [isScrolled, setIsScrolled] = useState(false)
  const [announcement, setAnnouncement] = useState('')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const lastSelectedId = useRef<string | null>(null)
  const homeScrollPosition = useRef(0)

  useEffect(() => {
    const updateScrollState = () => setIsScrolled(window.scrollY > 140)
    updateScrollState()
    window.addEventListener('scroll', updateScrollState, { passive: true })
    return () => window.removeEventListener('scroll', updateScrollState)
  }, [])

  useEffect(() => {
    if (!announcement) return
    const timeout = window.setTimeout(() => setAnnouncement(''), 2600)
    return () => window.clearTimeout(timeout)
  }, [announcement])

  const visibleSupplies = useMemo(
    () => filterSupplies(sortByNuance(supplies), searchTerm),
    [searchTerm, supplies],
  )
  const selectedSupply = supplies.find((supply) => supply.id === selectedId)

  useLayoutEffect(() => {
    if (selectedId || !lastSelectedId.current) return

    window.scrollTo(0, homeScrollPosition.current)
    const card = [...document.querySelectorAll<HTMLButtonElement>('[data-supply-id]')]
      .find((button) => button.dataset.supplyId === lastSelectedId.current)
    card?.focus({ preventScroll: true })
    lastSelectedId.current = null
  }, [selectedId])

  const activeMedium = supplies[0]?.medium ?? 'Oil pastel'
  const mediumLabel = activeMedium.toLowerCase().endsWith('s')
    ? activeMedium
    : `${activeMedium}s`

  const requestAdd = () => {
    setOpenPopover(null)
    setAnnouncement('L’ajout de pastels sera disponible dans un prochain lot.')
  }

  const loadSamples = () => {
    setSupplies(mockSupplies)
    setAnnouncement('Les huit pastels d’exemple ont été chargés.')
  }

  const leaveWelcome = () => {
    welcome.dismiss()
    setWelcomeRequested(false)
  }

  if (selectedSupply) {
    const index = visibleSupplies.findIndex((supply) => supply.id === selectedSupply.id)
    const navigateTo = (id: string) => {
      lastSelectedId.current = id
      setSelectedId(id)
    }

    return (
      <SupplyDetail
        onBack={() => setSelectedId(null)}
        onNext={index >= 0 && index < visibleSupplies.length - 1
          ? () => navigateTo(visibleSupplies[index + 1].id)
          : undefined}
        onPrevious={index > 0 ? () => navigateTo(visibleSupplies[index - 1].id) : undefined}
        onWearChange={(wearLevel) => setSupplies((current) => current.map((supply) =>
          supply.id === selectedSupply.id ? { ...supply, wearLevel } : supply,
        ))}
        supply={selectedSupply}
      />
    )
  }

  if (welcomeRequested || (supplies.length === 0 && !welcome.dismissed)) {
    return (
      <WelcomeScreen
        onAddFirstColor={() => {
          leaveWelcome()
          requestAdd()
        }}
        onExploreInventory={leaveWelcome}
        onLoadSamples={
          supplies.length === 0
            ? () => {
                leaveWelcome()
                loadSamples()
              }
            : undefined
        }
      />
    )
  }

  const showWelcome = () => {
    setOpenPopover(null)
    setSearchOpen(false)
    setSearchTerm('')
    setWelcomeRequested(true)
    window.scrollTo(0, 0)
  }

  const openSearch = () => {
    if (searchOpen) setSearchTerm('')
    setSearchOpen(!searchOpen)
    setOpenPopover(null)
  }

  const menuControl = (
    <div className="popover-anchor">
      <button
        aria-expanded={openPopover === 'menu'}
        aria-label="Ouvrir le menu"
        className="toolbar-icon-button"
        onClick={() => setOpenPopover(openPopover === 'menu' ? null : 'menu')}
        type="button"
      >
        <Menu aria-hidden="true" size={28} strokeWidth={2.5} />
      </button>
      <AnimatePresence>
        {openPopover === 'menu' && (
          <motion.div
            animate={{ opacity: 1, y: 0 }}
            className="toolbar-popover menu-popover"
            exit={{ opacity: 0, y: -4 }}
            initial={{ opacity: 0, y: -4 }}
            role="menu"
            transition={{ duration: 0.16 }}
          >
            <button
              aria-current="page"
              className="popover-item is-selected"
              onClick={() => {
                setOpenPopover(null)
                setSearchOpen(false)
                setSearchTerm('')
              }}
              role="menuitem"
              type="button"
            >
              Inventaire
            </button>
            <button
              className="popover-item"
              onClick={showWelcome}
              role="menuitem"
              type="button"
            >
              Welcome screen
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )

  const controls = (
    <div className="toolbar-controls">
      {isScrolled && menuControl}
      <div className="toolbar-spacer" />

      <button
        aria-expanded={searchOpen}
        aria-label={searchOpen ? 'Fermer la recherche' : 'Rechercher une couleur'}
        className="toolbar-icon-button search-action"
        onClick={openSearch}
        type="button"
      >
        {searchOpen ? (
          <X aria-hidden="true" size={19} strokeWidth={1.8} />
        ) : (
          <Search aria-hidden="true" size={19} strokeWidth={1.8} />
        )}
      </button>

      <div className="popover-anchor">
        <button
          aria-expanded={openPopover === 'display'}
          aria-label="Choisir le mode d’affichage"
          className="display-button"
          onClick={() => setOpenPopover(openPopover === 'display' ? null : 'display')}
          type="button"
        >
          <SlidersHorizontal aria-hidden="true" size={15} strokeWidth={1.8} />
          <span>Affichage</span>
        </button>
        <AnimatePresence>
          {openPopover === 'display' && (
            <motion.div
              animate={{ opacity: 1, y: 0 }}
              className="toolbar-popover display-popover"
              exit={{ opacity: 0, y: -4 }}
              initial={{ opacity: 0, y: -4 }}
              role="group"
              transition={{ duration: 0.16 }}
            >
              <span className="popover-label">Vue</span>
              <button
                aria-pressed={viewMode === 'list'}
                className={`view-option${viewMode === 'list' ? ' is-selected' : ''}`}
                onClick={() => {
                  setViewMode('list')
                  setOpenPopover(null)
                }}
                type="button"
              >
                <List aria-hidden="true" size={17} />
                Liste
              </button>
              <button
                aria-pressed={viewMode === 'grid'}
                className={`view-option${viewMode === 'grid' ? ' is-selected' : ''}`}
                onClick={() => {
                  setViewMode('grid')
                  setOpenPopover(null)
                }}
                type="button"
              >
                <Grid2X2 aria-hidden="true" size={16} />
                Grille
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )

  return (
    <main className="home-page">
      <div className="home-content">
        <header className="editorial-header">
          <div aria-hidden={isScrolled} className="masthead-menu" inert={isScrolled}>
            {menuControl}
          </div>
          <EditorialTitle />
        </header>

        <section aria-label="Commandes de l’inventaire" className="inventory-toolbar">
          <p aria-live="polite" className="inventory-summary">
            <span className="medium-label">{mediumLabel}</span>
            <span className="color-count">
              {supplies.length} {supplies.length === 1 ? 'couleur' : 'couleurs'}
            </span>
          </p>
          <div className="toolbar-slot">
            <AnimatePresence initial={false} mode="wait">
              {isScrolled ? (
                <motion.div
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  className="floating-toolbar"
                  exit={{ opacity: 0, y: -10, scale: 0.97 }}
                  initial={{ opacity: 0, y: -10, scale: 0.97 }}
                  key="floating"
                  transition={{ duration: 0.2, ease: 'easeOut' }}
                >
                  {controls}
                </motion.div>
              ) : (
                <motion.div
                  animate={{ opacity: 1, y: 0 }}
                  className="inline-toolbar"
                  exit={{ opacity: 0, y: -6 }}
                  initial={{ opacity: 0, y: -6 }}
                  key="inline"
                  transition={{ duration: 0.16 }}
                >
                  {controls}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </section>

        <AnimatePresence initial={false}>
          {searchOpen && (
            <motion.div
              animate={{ opacity: 1, height: 'auto' }}
              className={`search-field-wrap${isScrolled ? ' search-field-wrap-floating' : ''}`}
              exit={{ opacity: 0, height: 0 }}
              initial={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.18 }}
            >
              <label className={`search-field${isScrolled ? ' search-field-floating' : ''}`}>
                <Search aria-hidden="true" size={18} strokeWidth={1.8} />
                <input
                  autoComplete="off"
                  autoFocus
                  onChange={(event) => setSearchTerm(event.target.value)}
                  placeholder="Couleur, marque ou référence"
                  type="search"
                  value={searchTerm}
                />
                {searchTerm && (
                  <button
                    aria-label="Effacer la recherche"
                    className="clear-search"
                    onClick={() => setSearchTerm('')}
                    type="button"
                  >
                    <X aria-hidden="true" size={17} />
                  </button>
                )}
              </label>
            </motion.div>
          )}
        </AnimatePresence>

        <section aria-label="Nuancier de couleurs" className="inventory-section">
          {searchTerm && (
            <p aria-live="polite" className="result-count">
              {visibleSupplies.length} {visibleSupplies.length === 1 ? 'résultat' : 'résultats'}
            </p>
          )}

          {visibleSupplies.length > 0 ? (
            <motion.div
              className={viewMode === 'list' ? 'supply-list' : 'supply-grid'}
              layout
            >
              <AnimatePresence initial={false}>
                {visibleSupplies.map((supply, index) => {
                  const contrast = getContrastColor(supply.hexColor)
                  const cardStyle = {
                    backgroundColor: supply.hexColor,
                    color: contrast,
                  }
                  const metadata = [
                    supply.brand,
                    supply.reference,
                    `${supply.wearLevel}%`,
                  ].filter(Boolean).join(' · ')

                  return (
                    <motion.article
                      className={`supply-card${viewMode === 'list' ? ' supply-card-list' : ' supply-card-grid'}`}
                      key={supply.id}
                      layout
                      style={{
                        ...cardStyle,
                        zIndex: index + 1,
                      }}
                      transition={{ layout: { type: 'spring', stiffness: 360, damping: 32 } }}
                    >
                      <button
                        aria-label={`Voir ${supply.name}, ${metadata}`}
                        className="supply-card-button"
                        data-supply-id={supply.id}
                        onClick={() => {
                          homeScrollPosition.current = window.scrollY
                          lastSelectedId.current = supply.id
                          setOpenPopover(null)
                          setSelectedId(supply.id)
                          window.scrollTo(0, 0)
                        }}
                        type="button"
                      >
                        <h2>{supply.name}</h2>
                        <p>{metadata}</p>
                      </button>
                    </motion.article>
                  )
                })}
              </AnimatePresence>
            </motion.div>
          ) : supplies.length === 0 && !searchTerm ? (
            <div className="empty-state">
              <div aria-hidden="true" className="empty-mark">
                <Grid2X2 size={26} strokeWidth={1.4} />
              </div>
              <h2>Votre nuancier commence ici</h2>
              <p>Ajoutez vos couleurs ou rechargez le jeu de pastels d’exemple.</p>
              <button
                className="sample-button"
                onClick={loadSamples}
                type="button"
              >
                Charger 8 pastels d’exemple
              </button>
              <button className="empty-add-button" onClick={requestAdd} type="button">
                Ajouter ma première couleur
              </button>
            </div>
          ) : (
            <div className="no-results">
              <p>Aucune couleur ne correspond à « {searchTerm} ».</p>
              <button onClick={() => setSearchTerm('')} type="button">Effacer la recherche</button>
            </div>
          )}
        </section>

        <footer className="home-footer">
          <span>{supplies.length} {supplies.length === 1 ? 'bâtonnet' : 'bâtonnets'} dans votre collection</span>
        </footer>
      </div>

      <button
        aria-label="Ajouter une couleur"
        className="add-fab"
        onClick={requestAdd}
        type="button"
      >
        <Plus aria-hidden="true" size={25} strokeWidth={1.8} />
      </button>
      <p aria-live="polite" className={`announcement${announcement ? ' is-visible' : ''}`}>
        {announcement}
      </p>
    </main>
  )
}

export default App
