import { motion } from 'framer-motion'
import { Download, House, LayoutGrid, Upload, X, type LucideIcon } from 'lucide-react'
import { useLayoutEffect, useRef } from 'react'

interface NavigationDrawerProps {
  active: 'inventory' | 'welcome'
  returnFocus: HTMLElement | null
  onClose: () => void
  onInventory: () => void
  onWelcome: () => void
  onExport: () => void
  onImport: () => void
  onLoadSamples?: () => void
}

export function NavigationDrawer({
  active, returnFocus, onClose, onInventory, onWelcome, onExport, onImport, onLoadSamples,
}: NavigationDrawerProps) {
  const drawerRef = useRef<HTMLElement>(null)
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  useLayoutEffect(() => {
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    drawerRef.current?.querySelector<HTMLButtonElement>('button')?.focus({ preventScroll: true })

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onCloseRef.current()
        return
      }
      if (event.key !== 'Tab') return
      const buttons = drawerRef.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')
      if (!buttons?.length) return
      const first = buttons[0]
      const last = buttons[buttons.length - 1]
      if (event.shiftKey && (document.activeElement === first || !drawerRef.current?.contains(document.activeElement))) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && (document.activeElement === last || !drawerRef.current?.contains(document.activeElement))) {
        event.preventDefault()
        first.focus()
      }
    }

    const keepFocusInside = (event: FocusEvent) => {
      if (!drawerRef.current?.contains(event.target as Node)) {
        drawerRef.current?.querySelector<HTMLButtonElement>('button')?.focus({ preventScroll: true })
      }
    }
    document.addEventListener('keydown', handleKeyDown)
    document.addEventListener('focusin', keepFocusInside)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.removeEventListener('focusin', keepFocusInside)
      document.body.style.overflow = previousOverflow
      queueMicrotask(() => {
        const trigger = returnFocus?.isConnected && !returnFocus.closest('[inert]')
          ? returnFocus
          : document.querySelector<HTMLElement>('[aria-label="Ouvrir le menu"]:not([inert] *)')
        trigger?.focus({ preventScroll: true })
      })
    }
  }, [returnFocus])

  const item = (label: string, Icon: LucideIcon, action: () => void, selected = false) => (
    <button
      aria-current={selected ? 'page' : undefined}
      className={`drawer-item${selected ? ' is-selected' : ''}`}
      onClick={() => {
        onClose()
        action()
      }}
      type="button"
    >
      <Icon aria-hidden="true" size={20} strokeWidth={1.8} />
      {label}
    </button>
  )

  return (
    <motion.div
      animate={{ opacity: 1 }}
      className="drawer-overlay"
      initial={{ opacity: 0 }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <motion.section
        animate={{ x: 0 }}
        aria-label="Navigation"
        aria-modal="true"
        className="navigation-drawer"
        initial={{ x: '-100%' }}
        ref={drawerRef}
        role="dialog"
        transition={{ type: 'spring', stiffness: 350, damping: 34 }}
      >
        <div className="drawer-heading">
          <span>Art Inventory</span>
          <button aria-label="Fermer le menu" className="drawer-close" onClick={onClose} type="button">
            <X aria-hidden="true" size={22} />
          </button>
        </div>
        <nav aria-label="Navigation principale" className="drawer-navigation">
          {item('Inventaire', LayoutGrid, onInventory, active === 'inventory')}
          {item('Welcome screen', House, onWelcome, active === 'welcome')}
          {onLoadSamples && item('Charger 8 pastels d’exemple', LayoutGrid, onLoadSamples)}
          <div aria-hidden="true" className="drawer-divider" />
          {item('Exporter en JSON', Download, onExport)}
          {item('Importer un JSON', Upload, onImport)}
        </nav>
      </motion.section>
    </motion.div>
  )
}
