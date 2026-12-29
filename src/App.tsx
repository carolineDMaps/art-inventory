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
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ChangeEvent } from 'react'
import { EditorialTitle } from './components/EditorialTitle'
import { SupplyDetail } from './components/SupplyDetail'
import { SupplyForm } from './components/SupplyForm'
import { WelcomeScreen } from './components/WelcomeScreen'
import { mockSupplies } from './data/mockSupplies'
import { useInventory } from './hooks/useInventory'
import { useWelcomeScreen } from './hooks/useWelcomeScreen'
import { createArtSupply, type ArtSupply } from './types/artSupply'
import { getContrastColor } from './utils/contrast'
import { filterSupplies } from './utils/filterSupplies'
import {
  createInventoryBackup,
  mergeSuppliesById,
  parseInventoryBackup,
} from './utils/inventoryBackup'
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
  const [formMode, setFormMode] = useState<'create' | 'edit' | null>(null)
  const [newSupplyId, setNewSupplyId] = useState<string | null>(null)
  const [pendingImport, setPendingImport] = useState<{ fileName: string; supplies: ArtSupply[] } | null>(null)
  const [backupError, setBackupError] = useState<string | null>(null)
  const lastSelectedId = useRef<string | null>(null)
  const homeScrollPosition = useRef(0)
  const formTrigger = useRef<HTMLElement | null>(null)
  const importInput = useRef<HTMLInputElement>(null)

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
    if (!newSupplyId || formMode || selectedId || welcomeRequested) return
    const card = [...document.querySelectorAll<HTMLElement>('[data-supply-id]')]
      .find((element) => element.dataset.supplyId === newSupplyId)
    card?.scrollIntoView?.({ behavior: 'smooth', block: 'center' })
  }, [newSupplyId, formMode, selectedId, welcomeRequested])

  useLayoutEffect(() => {
    if (selectedId || !lastSelectedId.current) return

    window.scrollTo(0, homeScrollPosition.current)
    const card = [...document.querySelectorAll<HTMLButtonElement>('[data-supply-id]')]
      .find((button) => button.dataset.supplyId === lastSelectedId.current)
    if (card) card.focus({ preventScroll: true })
    else document.querySelector<HTMLInputElement>('.search-field input')?.focus({ preventScroll: true })
    lastSelectedId.current = null
  }, [selectedId])

  const activeMedium = supplies[0]?.medium ?? 'Oil pastel'
  const mediumLabel = activeMedium.toLowerCase().endsWith('s')
    ? activeMedium
    : `${activeMedium}s`

  const requestAdd = (trigger: HTMLElement) => {
    formTrigger.current = trigger
    setOpenPopover(null)
    setFormMode('create')
  }

  const loadSamples = () => {
    setSupplies(mockSupplies)
    setAnnouncement('Les huit pastels d’exemple ont été chargés.')
  }

  const exportInventory = () => {
    setOpenPopover(null)
    const backup = createInventoryBackup(supplies)
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `art-inventory-${new Date().toISOString().slice(0, 10)}.json`
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 0)
    setAnnouncement('La sauvegarde JSON a été téléchargée.')
  }

  const openImportPicker = () => {
    setOpenPopover(null)
    setBackupError(null)
    importInput.current?.click()
  }

  const handleImportFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0]
    event.currentTarget.value = ''
    if (!file) return

    if (!file.name.toLowerCase().endsWith('.json')) {
      setBackupError('Sélectionnez un fichier avec l’extension .json.')
      return
    }

    try {
      const importedSupplies = parseInventoryBackup(await file.text())
      setPendingImport({ fileName: file.name, supplies: importedSupplies })
      setBackupError(null)
    } catch (error) {
      setPendingImport(null)
      setBackupError(error instanceof Error
        ? error.message
        : 'Impossible de lire ce fichier JSON.')
    }
  }

  const closeImportDialog = () => {
    setPendingImport(null)
    setBackupError(null)
  }

  const applyImport = (mode: 'merge' | 'replace') => {
    if (!pendingImport) return
    setSupplies((current) => mode === 'merge'
      ? mergeSuppliesById(current, pendingImport.supplies)
      : pendingImport.supplies)
    setAnnouncement(mode === 'merge'
      ? `Fusion terminée : ${pendingImport.supplies.length} couleur(s) importée(s).`
      : `Inventaire remplacé : ${pendingImport.supplies.length} couleur(s) importée(s).`)
    closeImportDialog()
  }

  const leaveWelcome = () => {
    welcome.dismiss()
    setWelcomeRequested(false)
  }

  const sheet = (
    <AnimatePresence>
      {formMode && (
        <SupplyForm
          brands={supplies.map((supply) => supply.brand)}
          key={formMode}
          returnFocus={formTrigger.current}
          onClose={() => setFormMode(null)}
          onSave={(fields) => {
            if (formMode === 'edit' && selectedSupply) {
              setSupplies((current) => current.map((supply) =>
                supply.id === selectedSupply.id ? { ...supply, ...fields } : supply,
              ))
            } else if (formMode === 'create') {
              const supply = createArtSupply({
                ...fields,
                id: crypto.randomUUID(),
                createdAt: new Date().toISOString(),
              })
              setSearchTerm('')
              setSupplies((current) => [...current, supply])
              setNewSupplyId(supply.id)
              leaveWelcome()
            }
            setFormMode(null)
          }}
          supply={formMode === 'edit' ? selectedSupply : undefined}
        />
      )}
    </AnimatePresence>
  )

  const backupControls = (
    <>
      <input
        accept=".json,application/json"
        aria-label="Choisir un fichier JSON à importer"
        className="visually-hidden"
        onChange={handleImportFile}
        ref={importInput}
        tabIndex={-1}
        type="file"
      />
      <AnimatePresence>
        {(pendingImport || backupError) && (
          <motion.div
            animate={{ opacity: 1 }}
            className="backup-overlay"
            exit={{ opacity: 0 }}
            initial={{ opacity: 0 }}
            onClick={(event) => {
              if (event.target === event.currentTarget) closeImportDialog()
            }}
          >
            <motion.section
              animate={{ opacity: 1, y: 0 }}
              aria-labelledby="backup-dialog-title"
              aria-modal="true"
              className="backup-dialog"
              exit={{ opacity: 0, y: 24 }}
              initial={{ opacity: 0, y: 24 }}
              role={backupError ? 'alertdialog' : 'dialog'}
              transition={{ type: 'spring', stiffness: 320, damping: 30 }}
            >
              <div className="backup-dialog-heading">
                <h2 id="backup-dialog-title">{backupError ? 'Import impossible' : 'Importer l’inventaire'}</h2>
                <button
                  aria-label="Fermer"
                  className="backup-close"
                  onClick={closeImportDialog}
                  type="button"
                >
                  <X aria-hidden="true" size={20} />
                </button>
              </div>
              {backupError ? (
                <>
                  <p className="backup-error" role="alert">{backupError}</p>
                  <button className="backup-primary" onClick={closeImportDialog} type="button">
                    Fermer
                  </button>
                </>
              ) : pendingImport && (
                <>
                  <p className="backup-file-name">{pendingImport.fileName}</p>
                  <p className="backup-description">
                    {pendingImport.supplies.length} couleur(s) trouvée(s). Choisissez comment les ajouter à votre inventaire.
                  </p>
                  <button className="backup-primary" onClick={() => applyImport('merge')} type="button">
                    Fusionner
                  </button>
                  <p className="backup-hint">Met à jour les couleurs ayant le même ID et conserve les autres.</p>
                  <button className="backup-secondary" onClick={() => applyImport('replace')} type="button">
                    Remplacer l’inventaire
                  </button>
                  <p className="backup-hint">Écrase l’inventaire local actuel.</p>
                </>
              )}
            </motion.section>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )

  if (selectedSupply) {
    const index = visibleSupplies.findIndex((supply) => supply.id === selectedSupply.id)
    const navigateTo = (id: string) => {
      lastSelectedId.current = id
      setSelectedId(id)
    }

    return (
      <>
      <div inert={Boolean(formMode)}>
      <SupplyDetail
        onBack={() => setSelectedId(null)}
        onEdit={(trigger) => {
          formTrigger.current = trigger
          setFormMode('edit')
        }}
        onNext={index >= 0 && index < visibleSupplies.length - 1
          ? () => navigateTo(visibleSupplies[index + 1].id)
          : undefined}
        onPrevious={index > 0 ? () => navigateTo(visibleSupplies[index - 1].id) : undefined}
        onWearChange={(wearLevel) => setSupplies((current) => current.map((supply) =>
          supply.id === selectedSupply.id ? { ...supply, wearLevel } : supply,
        ))}
        supply={selectedSupply}
      />
      </div>
      {sheet}
      </>
    )
  }

  if (welcomeRequested || (supplies.length === 0 && !welcome.dismissed)) {
    return (
      <>
      <div inert={Boolean(formMode)}>
      <WelcomeScreen
        onAddFirstColor={requestAdd}
        onExploreInventory={leaveWelcome}
        onExportInventory={exportInventory}
        onImportInventory={openImportPicker}
        onLoadSamples={
          supplies.length === 0
            ? () => {
                leaveWelcome()
                loadSamples()
              }
            : undefined
        }
      />
      </div>
      {sheet}
      {backupControls}
      </>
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
            <div aria-hidden="true" className="popover-divider" />
            <button
              className="popover-item"
              onClick={exportInventory}
              role="menuitem"
              type="button"
            >
              Exporter en JSON
            </button>
            <button
              className="popover-item"
              onClick={openImportPicker}
              role="menuitem"
              type="button"
            >
              Importer un JSON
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
    <>
    <main className="home-page" inert={Boolean(formMode)}>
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
                      animate={{ opacity: 1, rotate: 0, y: 0 }}
                      className={`supply-card${viewMode === 'list' ? ' supply-card-list' : ' supply-card-grid'}`}
                      key={supply.id}
                      initial={supply.id === newSupplyId ? { opacity: 0, rotate: 4, y: 18 } : false}
                      onAnimationComplete={() => {
                        if (supply.id === newSupplyId) setNewSupplyId(null)
                      }}
                      layout
                      style={{
                        ...cardStyle,
                        zIndex: index + 1,
                      }}
                      transition={{ type: 'spring', stiffness: 220, damping: 22, layout: { type: 'spring', stiffness: 360, damping: 32 } }}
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
              <button className="empty-add-button" onClick={(event) => requestAdd(event.currentTarget)} type="button">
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
        onClick={(event) => requestAdd(event.currentTarget)}
        type="button"
      >
        <Plus aria-hidden="true" size={25} strokeWidth={1.8} />
      </button>
      <p aria-live="polite" className={`announcement${announcement ? ' is-visible' : ''}`}>
        {announcement}
      </p>
    </main>
    {sheet}
    {backupControls}
    </>
  )
}

export default App
