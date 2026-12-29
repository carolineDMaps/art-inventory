// @vitest-environment jsdom
import { act, type ComponentPropsWithoutRef, type ReactNode } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import { mockSupplies } from './data/mockSupplies'
import { INVENTORY_STORAGE_KEY } from './hooks/useInventory'
import { WELCOME_STORAGE_KEY } from './hooks/useWelcomeScreen'
import { getContrastColor } from './utils/contrast'
import { createInventoryBackup } from './utils/inventoryBackup'
import { sortByNuance } from './utils/sortByNuance'

vi.mock('framer-motion', async () => {
  const { createElement, Fragment } = await import('react')
  type MotionProps = ComponentPropsWithoutRef<'div'> & {
    animate?: unknown
    exit?: unknown
    initial?: unknown
    layout?: unknown
    transition?: unknown
    drag?: unknown
    dragConstraints?: unknown
    dragElastic?: unknown
    onDragEnd?: unknown
    onAnimationComplete?: unknown
  }
  const element = (tag: 'div' | 'article' | 'section') => ({
    children,
    animate,
    exit,
    initial,
    layout,
    transition,
    drag,
    dragConstraints,
    dragElastic,
    onDragEnd,
    onAnimationComplete,
    ...props
  }: MotionProps) => createElement(tag, props, children)

  return {
    AnimatePresence: ({ children }: { children: ReactNode }) =>
      createElement(Fragment, null, children),
    motion: {
      div: element('div'),
      article: element('article'),
      section: element('section'),
    },
  }
})

describe('inventory scroll controls', () => {
  let container: HTMLDivElement
  let root: Root

  const scrollTo = async (position: number) => {
    Object.defineProperty(window, 'scrollY', { configurable: true, value: position })
    await act(async () => window.dispatchEvent(new Event('scroll')))
  }

  beforeEach(async () => {
    Object.defineProperty(globalThis, 'IS_REACT_ACT_ENVIRONMENT', {
      configurable: true,
      value: true,
    })
    Object.defineProperty(window, 'scrollY', { configurable: true, value: 0 })
    localStorage.clear()
    localStorage.setItem(INVENTORY_STORAGE_KEY, JSON.stringify(mockSupplies))
    container = document.createElement('div')
    document.body.appendChild(container)
    root = createRoot(container)
    await act(async () => root.render(<App />))
  })

  afterEach(async () => {
    await act(async () => root.unmount())
    container.remove()
  })

  it.each(['list', 'grid'])('keeps the toolbar and open search slots in place in %s view', async (view) => {
    if (view === 'grid') {
      const displayButton = container.querySelector<HTMLButtonElement>('.display-button')
      await act(async () => displayButton?.click())
      const gridButton = [...container.querySelectorAll<HTMLButtonElement>('.view-option')]
        .find((button) => button.textContent?.trim() === 'Grille')
      expect(gridButton).toBeDefined()
      await act(async () => gridButton?.click())
      expect(container.querySelector('.supply-grid')).not.toBeNull()
    }

    const toolbarSlot = container.querySelector('.toolbar-slot')
    const searchButton = container.querySelector<HTMLButtonElement>('.search-action')
    expect(toolbarSlot?.querySelector('.inline-toolbar')).not.toBeNull()
    expect(searchButton).not.toBeNull()
    await act(async () => searchButton?.click())

    const searchSlot = container.querySelector('.search-field-wrap')
    const field = container.querySelector<HTMLInputElement>('.search-field input')
    expect(searchSlot).not.toBeNull()
    expect(field).not.toBeNull()
    expect(document.activeElement).toBe(field)
    const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set
    await act(async () => {
      setValue?.call(field, 'Sennelier')
      field?.dispatchEvent(new Event('input', { bubbles: true }))
    })
    expect(container.querySelectorAll('.supply-card')).toHaveLength(3)

    await scrollTo(141)
    expect(container.querySelector('.toolbar-slot')).toBe(toolbarSlot)
    expect(toolbarSlot?.querySelector('.floating-toolbar')).not.toBeNull()
    expect(container.querySelector('.search-field-wrap')).toBe(searchSlot)
    expect(container.querySelector('.search-field-floating input')).toBe(field)
    expect(field?.value).toBe('Sennelier')

    await scrollTo(139)
    expect(container.querySelector('.toolbar-slot')).toBe(toolbarSlot)
    expect(toolbarSlot?.querySelector('.inline-toolbar')).not.toBeNull()
    expect(container.querySelector('.search-field-wrap')).toBe(searchSlot)
    expect(container.querySelector('.search-field input')).toBe(field)
    expect(container.querySelector('.search-field-floating')).toBeNull()
  })
})

describe('supply detail', () => {
  let container: HTMLDivElement
  let root: Root
  const supplies = [
    { ...mockSupplies[0], notes: 'Texture crémeuse' },
    { ...mockSupplies[3], reference: undefined },
  ]

  beforeEach(async () => {
    Object.defineProperty(globalThis, 'IS_REACT_ACT_ENVIRONMENT', {
      configurable: true,
      value: true,
    })
    Object.defineProperty(window, 'scrollY', { configurable: true, value: 0 })
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
    localStorage.clear()
    localStorage.setItem(INVENTORY_STORAGE_KEY, JSON.stringify(supplies))
    container = document.createElement('div')
    document.body.appendChild(container)
    root = createRoot(container)
    await act(async () => root.render(<App />))
  })

  afterEach(async () => {
    await act(async () => root.unmount())
    container.remove()
    vi.restoreAllMocks()
  })

  it.each([
    { view: 'list', supply: supplies[0] },
    { view: 'grid', supply: supplies[1] },
  ])('opens and returns to the $view view without changing inventory', async ({ view, supply }) => {
    if (view === 'grid') {
      await act(async () => container.querySelector<HTMLButtonElement>('.display-button')?.click())
      const gridButton = [...container.querySelectorAll<HTMLButtonElement>('.view-option')]
        .find((button) => button.textContent?.trim() === 'Grille')
      await act(async () => gridButton?.click())
    }

    await act(async () => container.querySelector<HTMLButtonElement>('.search-action')?.click())
    const search = container.querySelector<HTMLInputElement>('.search-field input')
    const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set
    await act(async () => {
      setValue?.call(search, supply.name)
      search?.dispatchEvent(new Event('input', { bubbles: true }))
    })

    Object.defineProperty(window, 'scrollY', { configurable: true, value: 180 })
    const card = container.querySelector<HTMLButtonElement>(`[data-supply-id="${supply.id}"]`)
    expect(card).not.toBeNull()
    await act(async () => card?.click())

    const detail = container.querySelector<HTMLElement>('.detail-page')
    expect(detail?.style.backgroundColor).toBe(
      `rgb(${supply.hexColor.slice(1).match(/../g)?.map((channel) => parseInt(channel, 16)).join(', ')})`,
    )
    expect(detail?.style.color).toBe(getContrastColor(supply.hexColor) === '#FFFFFF'
      ? 'rgb(255, 255, 255)'
      : 'rgb(24, 24, 27)')
    expect(detail?.querySelector('h1')?.textContent).toBe(supply.name)
    expect(detail?.textContent).toContain(supply.brand)
    expect(detail?.textContent).toContain(supply.medium)
    expect(detail?.textContent).toContain(`${supply.wearLevel}%`)
    expect(detail?.querySelector('.detail-metadata')?.textContent)
      .toBe([supply.brand, supply.reference].filter(Boolean).join(' · '))
    expect(detail?.querySelector('.detail-notes')?.textContent ?? '')
      .toBe(supply.notes ? `Notes${supply.notes}` : '')
    expect(detail?.querySelector('.detail-illustration svg [stroke="currentColor"]')).not.toBeNull()
    expect(detail?.querySelector<HTMLButtonElement>('.detail-edit')?.disabled).toBe(false)
    expect(detail?.querySelector<HTMLButtonElement>('[aria-label="Couleur précédente"]')?.disabled).toBe(true)
    expect(detail?.querySelector<HTMLButtonElement>('[aria-label="Couleur suivante"]')?.disabled).toBe(true)

    await act(async () => detail?.querySelector<HTMLButtonElement>('.detail-back')?.click())
    expect(container.querySelector(view === 'list' ? '.supply-list' : '.supply-grid')).not.toBeNull()
    expect(container.querySelector<HTMLInputElement>('.search-field input')?.value).toBe(supply.name)
    expect(container.querySelectorAll('.supply-card')).toHaveLength(1)
    expect(document.activeElement?.getAttribute('data-supply-id')).toBe(supply.id)
    expect(window.scrollTo).toHaveBeenLastCalledWith(0, 180)
    expect(JSON.parse(localStorage.getItem(INVENTORY_STORAGE_KEY) ?? '[]')).toEqual(
      JSON.parse(JSON.stringify(supplies)),
    )
  })

  it('navigates through the visible colors in home order and restores focus', async () => {
    const [first, second] = sortByNuance(supplies)
    await act(async () => container.querySelector<HTMLButtonElement>(`[data-supply-id="${first.id}"]`)?.click())
    const previous = container.querySelector<HTMLButtonElement>('[aria-label="Couleur précédente"]')
    const next = container.querySelector<HTMLButtonElement>('[aria-label="Couleur suivante"]')
    expect(previous?.disabled).toBe(true)
    expect(next?.disabled).toBe(false)

    await act(async () => next?.click())
    expect(container.querySelector('.detail-information h1')?.textContent).toBe(second.name)
    expect(next?.disabled).toBe(true)
    expect(previous?.disabled).toBe(false)

    await act(async () => previous?.click())
    expect(container.querySelector('.detail-information h1')?.textContent).toBe(first.name)
    await act(async () => next?.click())
    await act(async () => container.querySelector<HTMLButtonElement>('.detail-back')?.click())
    expect(document.activeElement?.getAttribute('data-supply-id')).toBe(second.id)
  })

  it('adjusts wear by swipe, tap and keyboard input and persists it', async () => {
    await act(async () => container.querySelector<HTMLButtonElement>(`[data-supply-id="${supplies[0].id}"]`)?.click())
    const slider = container.querySelector<HTMLInputElement>('[aria-label="Pourcentage restant"]')
    expect(slider).not.toBeNull()
    if (!slider) throw new Error('Wear control missing')
    slider.setPointerCapture = vi.fn()
    slider.getBoundingClientRect = () => new DOMRect(0, 0, 200, 80)

    const pointer = (type: string, clientX: number) => {
      const event = new MouseEvent(type, { bubbles: true, cancelable: true, button: 0, clientX })
      Object.defineProperties(event, {
        isPrimary: { value: true },
        pointerId: { value: 1 },
      })
      slider.dispatchEvent(event)
    }

    await act(async () => {
      pointer('pointerdown', 100)
      pointer('pointermove', 60)
      pointer('pointerup', 60)
    })
    expect(slider.value).toBe('68')
    expect(JSON.parse(localStorage.getItem(INVENTORY_STORAGE_KEY) ?? '[]')[0].wearLevel).toBe(68)

    await act(async () => {
      pointer('pointerdown', 180)
      pointer('pointerup', 180)
    })
    expect(slider.value).toBe('78')

    await act(async () => {
      pointer('pointerdown', 20)
      pointer('pointermove', -200)
      pointer('pointerup', -200)
    })
    expect(slider.value).toBe('0')

    await act(async () => {
      pointer('pointerdown', 100)
      pointer('pointermove', 400)
      pointer('pointerup', 400)
    })
    expect(slider.value).toBe('100')

    await act(async () => {
      pointer('pointerdown', 20)
      pointer('pointerup', 20)
    })
    expect(slider.value).toBe('90')

    const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set
    await act(async () => {
      setValue?.call(slider, '43')
      slider.dispatchEvent(new Event('input', { bubbles: true }))
    })
    expect(slider.value).toBe('43')
    await act(async () => root.unmount())
    root = createRoot(container)
    await act(async () => root.render(<App />))
    await act(async () => container.querySelector<HTMLButtonElement>(`[data-supply-id="${supplies[0].id}"]`)?.click())
    expect(container.querySelector<HTMLInputElement>('[aria-label="Pourcentage restant"]')?.value).toBe('43')
  })
})

describe('welcome screen', () => {
  let container: HTMLDivElement
  let root: Root

  const renderApp = async () => {
    container = document.createElement('div')
    document.body.appendChild(container)
    root = createRoot(container)
    await act(async () => root.render(<App />))
  }

  const remount = async () => {
    await act(async () => root.unmount())
    container.remove()
    await renderApp()
  }

  const clickButton = async (label: string) => {
    const button = [...container.querySelectorAll<HTMLButtonElement>('button')]
      .find((candidate) => candidate.textContent?.trim() === label)
    expect(button, label).toBeDefined()
    await act(async () => button?.click())
  }

  beforeEach(() => {
    Object.defineProperty(globalThis, 'IS_REACT_ACT_ENVIRONMENT', {
      configurable: true,
      value: true,
    })

    localStorage.clear()
    window.history.replaceState(null, '', '/')
  })

  afterEach(async () => {
    await act(async () => root.unmount())
    container.remove()
    window.history.replaceState(null, '', '/')
  })

  it('opens the form from welcome without dismissing it when cancelled', async () => {
    await renderApp()
    expect(container.querySelector('.welcome-page')).not.toBeNull()
    expect(container.querySelectorAll('.welcome-card')).toHaveLength(3)

    await clickButton('Ajouter ma 1ère couleur')
    expect(container.querySelector('[role="dialog"]')).not.toBeNull()
    expect(container.querySelector('.welcome-page')).not.toBeNull()
    await act(async () => container.querySelector<HTMLButtonElement>('.sheet-close')?.click())
    expect(container.querySelector('.welcome-page')).not.toBeNull()
    expect(localStorage.getItem(WELCOME_STORAGE_KEY)).toBeNull()

    await remount()
    expect(container.querySelector('.welcome-page')).not.toBeNull()
  })

  it('loads the sample pastels from the welcome menu', async () => {
    await renderApp()
    await act(async () => container.querySelector<HTMLButtonElement>('[aria-label="Ouvrir le menu"]')?.click())
    await clickButton('Charger 8 pastels d’exemple')
    expect(container.querySelector('.welcome-page')).toBeNull()
    expect(container.querySelectorAll('.supply-card')).toHaveLength(mockSupplies.length)
  })

  it('skips the welcome screen with sample pastels in ?demo mode', async () => {
    window.history.replaceState(null, '', '/?demo')
    await renderApp()
    expect(container.querySelector('.welcome-page')).toBeNull()
    expect(container.querySelectorAll('.supply-card')).toHaveLength(mockSupplies.length)
  })

  it('switches to the welcome screen from the menu without touching the inventory', async () => {
    localStorage.setItem(INVENTORY_STORAGE_KEY, JSON.stringify(mockSupplies))
    await renderApp()
    const openMenu = () =>
      act(async () => container.querySelector<HTMLButtonElement>('[aria-label="Ouvrir le menu"]')?.click())

    await openMenu()
    await clickButton('Welcome screen')
    expect(container.querySelector('.welcome-page')).not.toBeNull()
    expect(document.activeElement).toBe(container.querySelector('[aria-label="Ouvrir le menu"]'))

    await openMenu()
    const items = [...container.querySelectorAll('.drawer-item')].map((item) => item.textContent?.trim())
    expect(items).toEqual([
      'Inventaire',
      'Welcome screen',
      'Exporter en JSON',
      'Importer un JSON',
    ])
    await clickButton('Inventaire')
    expect(container.querySelector('.welcome-page')).toBeNull()
    expect(document.activeElement).toBe(container.querySelector('[aria-label="Ouvrir le menu"]'))
    expect(container.querySelectorAll('.supply-card')).toHaveLength(mockSupplies.length)
    expect(JSON.parse(localStorage.getItem(INVENTORY_STORAGE_KEY) ?? '[]')).toHaveLength(mockSupplies.length)
  })

  it.each(['welcome', 'inventory'])('contains focus and restores it when closing the %s drawer', async (screen) => {
    if (screen === 'inventory') localStorage.setItem(INVENTORY_STORAGE_KEY, JSON.stringify(mockSupplies))
    await renderApp()
    document.body.style.overflow = 'auto'
    const trigger = container.querySelector<HTMLButtonElement>('[aria-label="Ouvrir le menu"]')
    await act(async () => trigger?.click())

    const dialog = container.querySelector<HTMLElement>('[role="dialog"][aria-label="Navigation"]')
    const close = dialog?.querySelector<HTMLButtonElement>('[aria-label="Fermer le menu"]')
    const items = dialog?.querySelectorAll<HTMLButtonElement>('.drawer-item')
    expect(dialog?.getAttribute('aria-modal')).toBe('true')
    expect(document.body.style.overflow).toBe('hidden')
    expect(document.activeElement).toBe(close)
    expect(dialog?.querySelector('[aria-current="page"]')?.textContent?.trim())
      .toBe(screen === 'welcome' ? 'Welcome screen' : 'Inventaire')
    expect(items?.length).toBeGreaterThan(0)
    const last = items?.[items.length - 1]
    await act(async () => {
      close?.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: 'Tab', shiftKey: true }))
    })
    expect(document.activeElement).toBe(last)
    await act(async () => {
      last?.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: 'Tab' }))
    })
    expect(document.activeElement).toBe(close)
    await act(async () => document.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: 'Escape' })))
    expect(container.querySelector('[aria-label="Navigation"][role="dialog"]')).toBeNull()
    expect(document.body.style.overflow).toBe('auto')
    expect(document.activeElement).toBe(trigger)

    await act(async () => trigger?.click())
    await act(async () => container.querySelector<HTMLElement>('.drawer-overlay')?.click())
    expect(container.querySelector('[aria-label="Navigation"][role="dialog"]')).toBeNull()
    expect(document.activeElement).toBe(trigger)
    document.body.style.overflow = ''
  })

  it('imports a JSON file by merging or replacing without changing the storage key', async () => {
    localStorage.setItem(INVENTORY_STORAGE_KEY, JSON.stringify(mockSupplies.slice(0, 2)))
    await renderApp()

    const selectBackup = async (supplies: typeof mockSupplies, fileName: string) => {
      await act(async () => container.querySelector<HTMLButtonElement>('[aria-label="Ouvrir le menu"]')?.click())
      await clickButton('Importer un JSON')
      const input = container.querySelector<HTMLInputElement>('input[type="file"]')
      expect(input).not.toBeNull()
      if (!input) throw new Error('Backup file input missing')
      const file = new File(
        [JSON.stringify(createInventoryBackup(supplies))],
        fileName,
        { type: 'application/json' },
      )
      Object.defineProperty(file, 'text', {
        value: async () => JSON.stringify(createInventoryBackup(supplies)),
      })
      Object.defineProperty(input, 'files', { configurable: true, value: [file] })
      await act(async () => {
        input.dispatchEvent(new Event('change', { bubbles: true }))
        await Promise.resolve()
      })
    }

    const updated = { ...mockSupplies[1], name: 'Nom importé' }
    const added = { ...mockSupplies[2], id: 'imported-extra' }
    await selectBackup([updated, added], 'fusion.json')
    expect(container.querySelector('[role="dialog"]')?.textContent).toContain('2 couleur(s) trouvée(s)')
    await clickButton('Fusionner')
    expect(JSON.parse(localStorage.getItem(INVENTORY_STORAGE_KEY) ?? '[]')).toEqual([
      mockSupplies[0],
      updated,
      added,
    ])

    const replacement = [{ ...mockSupplies[3], id: 'replacement-only' }]
    await selectBackup(replacement, 'remplacement.json')
    await clickButton('Remplacer l’inventaire')
    expect(JSON.parse(localStorage.getItem(INVENTORY_STORAGE_KEY) ?? '[]')).toEqual(replacement)
    expect(localStorage.getItem('art-inventory:supplies')).not.toBeNull()
  })
})

describe('shared pastel form', () => {
  let container: HTMLDivElement
  let root: Root

  const render = async () => {
    container = document.createElement('div')
    document.body.appendChild(container)
    root = createRoot(container)
    await act(async () => root.render(<App />))
  }

  const setField = async (selector: string, value: string) => {
    const field = container.querySelector<HTMLInputElement | HTMLTextAreaElement>(selector)
    if (!field) throw new Error(`Missing field: ${selector}`)
    const prototype = field instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype
    await act(async () => {
      Object.getOwnPropertyDescriptor(prototype, 'value')?.set?.call(field, value)
      field.dispatchEvent(new Event('input', { bubbles: true }))
    })
  }

  const selectBrand = async (value: string) => {
    await act(async () => container.querySelector<HTMLButtonElement>('#supply-brand')?.click())
    const name = value === 'other' ? 'Autre marque…' : value.slice('brand:'.length)
    const option = [...container.querySelectorAll<HTMLButtonElement>('.brand-option')]
      .find((button) => button.textContent?.trim() === name)
    if (!option) throw new Error(`Missing brand: ${name}`)
    await act(async () => option.click())
  }

  beforeEach(() => {
    Object.defineProperty(globalThis, 'IS_REACT_ACT_ENVIRONMENT', { configurable: true, value: true })
    localStorage.clear()
    window.history.replaceState(null, '', '/')
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
  })

  afterEach(async () => {
    await act(async () => root.unmount())
    container.remove()
    vi.restoreAllMocks()
  })

  it.each(['welcome', 'inventory', 'detail'])('opens %s at the top without focusing a field', async (entry) => {
    if (entry !== 'welcome') localStorage.setItem(INVENTORY_STORAGE_KEY, JSON.stringify(mockSupplies))
    await render()

    if (entry === 'inventory') {
      await act(async () => container.querySelector<HTMLButtonElement>('.search-action')?.click())
      expect(document.activeElement).toBe(container.querySelector('.search-field input'))
    } else if (entry === 'detail') {
      await act(async () => container.querySelector<HTMLButtonElement>('[data-supply-id]')?.click())
    }

    const trigger = container.querySelector<HTMLButtonElement>(
      entry === 'welcome' ? '.welcome-cta' : entry === 'inventory' ? '.add-fab' : '.detail-edit',
    )
    const focus = vi.spyOn(HTMLElement.prototype, 'focus')
    await act(async () => trigger?.click())

    const sheet = container.querySelector<HTMLElement>('.sheet-content')
    const name = container.querySelector<HTMLInputElement>('#supply-name')
    expect(sheet?.scrollTop).toBe(0)
    expect(document.activeElement?.matches('input, textarea, [contenteditable="true"]')).toBe(false)
    expect(focus).not.toHaveBeenCalled()
    expect(name).not.toBeNull()
    name?.focus()
    expect(document.activeElement).toBe(name)
  })

  it('validates and saves a new pastel from welcome, including its wear and notes', async () => {
    await render()
    await act(async () => container.querySelector<HTMLButtonElement>('.welcome-cta')?.click())
    const submit = container.querySelector<HTMLButtonElement>('.sheet-submit')
    expect(submit?.disabled).toBe(true)
    await setField('#supply-name', '  Bleu nuit  ')
    await selectBrand('other')
    await setField('#supply-other-brand', '  Maison  ')
    await act(async () => container.querySelector<HTMLButtonElement>('.sheet-color')?.click())
    await setField('#supply-hex', '#12XY00')
    expect(submit?.disabled).toBe(true)
    expect(container.querySelector<HTMLButtonElement>('.color-selection-submit')?.disabled).toBe(true)
    expect(container.querySelector('#supply-hex')?.getAttribute('aria-invalid')).toBe('true')
    await setField('#supply-hex', '#123456')
    expect(submit?.disabled).toBe(true)
    await act(async () => container.querySelector<HTMLButtonElement>('.color-selection-submit')?.click())
    await setField('[aria-label="Pourcentage restant"]', '37')
    await setField('#supply-notes', 'Crémeux')
    expect(submit?.disabled).toBe(false)
    await act(async () => submit?.click())
    expect(container.querySelector('[role="dialog"]')).toBeNull()
    expect(container.querySelector('.welcome-page')).toBeNull()
    expect(container.querySelector('.supply-card h2')?.textContent).toBe('Bleu nuit')
    expect(JSON.parse(localStorage.getItem(INVENTORY_STORAGE_KEY) ?? '[]')).toEqual([
      expect.objectContaining({ name: 'Bleu nuit', brand: 'Maison', hexColor: '#123456', wearLevel: 37, notes: 'Crémeux', medium: 'Oil pastel' }),
    ])
    expect(localStorage.getItem(WELCOME_STORAGE_KEY)).toBe('true')
    await act(async () => root.unmount())
    root = createRoot(container)
    await act(async () => root.render(<App />))
    expect(container.querySelector('.supply-card h2')?.textContent).toBe('Bleu nuit')
    await act(async () => container.querySelector<HTMLButtonElement>('.add-fab')?.click())
    await act(async () => container.querySelector<HTMLButtonElement>('#supply-brand')?.click())
    expect([...container.querySelectorAll<HTMLButtonElement>('.brand-option')]
      .some((option) => option.textContent === 'Maison')).toBe(true)
  })

  it('offers reference and collection brands, deduplicated and ordered by frequency', async () => {
    const stored = [
      { ...mockSupplies[0], brand: 'Atelier personnel' },
      { ...mockSupplies[1], brand: 'sennelier' },
      { ...mockSupplies[2], brand: 'Sennelier' },
      { ...mockSupplies[3], brand: "Caran d’Ache" },
    ]
    localStorage.setItem(INVENTORY_STORAGE_KEY, JSON.stringify(stored))
    await render()
    await act(async () => container.querySelector<HTMLButtonElement>('.add-fab')?.click())
    const trigger = container.querySelector<HTMLButtonElement>('#supply-brand')
    expect(trigger?.textContent).toBe('Choisir une marque')
    await act(async () => trigger?.click())
    const search = container.querySelector<HTMLInputElement>('#brand-search')
    expect(search?.getAttribute('aria-label')).toBe('Rechercher une marque')
    expect(container.querySelector('label[for="brand-search"]')).toBeNull()
    expect(container.querySelector('.brand-search-wrap svg')?.getAttribute('aria-hidden')).toBe('true')
    const options = [...container.querySelectorAll<HTMLButtonElement>('.brand-option')]
    expect(options[0].textContent).toBe('sennelier')
    expect(options.filter((option) => option.textContent?.toLowerCase() === 'sennelier')).toHaveLength(1)
    expect(options.filter((option) => option.textContent?.replace('’', "'") === "Caran d'Ache")).toHaveLength(1)
    expect(options.some((option) => option.textContent === 'Atelier personnel')).toBe(true)
    expect(options.some((option) => option.textContent === 'Mungyo')).toBe(true)
    expect(options.at(-1)?.textContent).toBe('Autre marque…')
    await setField('#brand-search', 'ATELIER')
    expect([...container.querySelectorAll<HTMLButtonElement>('.brand-option')].map((option) => option.textContent))
      .toEqual(['Atelier personnel', 'Autre marque…'])
    await setField('#brand-search', 'aucune')
    expect(container.querySelector('.brand-no-results')?.textContent).toBe('Aucune marque trouvée.')
    await act(async () => container.querySelector<HTMLButtonElement>('.brand-selection-view .color-selection-back')?.click())
    expect(document.activeElement).toBe(trigger)
    await selectBrand('brand:Mungyo')
    expect(container.querySelector('#supply-other-brand')).toBeNull()
    await selectBrand('other')
    expect(container.querySelector<HTMLInputElement>('#supply-other-brand')?.value).toBe('')
    await setField('#supply-other-brand', '  ')
    await setField('#supply-name', 'Test')
    await act(async () => container.querySelector<HTMLButtonElement>('.sheet-color')?.click())
    await act(async () => container.querySelector<HTMLButtonElement>('.color-selection-submit')?.click())
    expect(container.querySelector<HTMLButtonElement>('.sheet-submit')?.disabled).toBe(true)
    await setField('#supply-other-brand', 'Nouvelle marque')
    expect(container.querySelector<HTMLButtonElement>('.sheet-submit')?.disabled).toBe(false)
    await selectBrand('brand:Mungyo')
    expect(container.querySelector<HTMLButtonElement>('.sheet-submit')?.disabled).toBe(false)
    await selectBrand('other')
    expect(container.querySelector<HTMLInputElement>('#supply-other-brand')?.value).toBe('Nouvelle marque')
    await selectBrand('brand:Mungyo')
    await act(async () => container.querySelector<HTMLButtonElement>('.sheet-submit')?.click())
    const saved = JSON.parse(localStorage.getItem(INVENTORY_STORAGE_KEY) ?? '[]')
    expect(saved).toHaveLength(stored.length + 1)
    expect(saved.at(-1)).toMatchObject({ name: 'Test', brand: 'Mungyo' })
  })

  it('preselects an existing custom brand in edit without changing its spelling', async () => {
    const supplies = [
      { ...mockSupplies[0], brand: 'atelier privé' },
      { ...mockSupplies[1], brand: 'Atelier Privé' },
    ]
    localStorage.setItem(INVENTORY_STORAGE_KEY, JSON.stringify(supplies))
    await render()
    await act(async () => container.querySelector<HTMLButtonElement>(`[data-supply-id="${supplies[1].id}"]`)?.click())
    await act(async () => container.querySelector<HTMLButtonElement>('.detail-edit')?.click())
    const trigger = container.querySelector<HTMLButtonElement>('#supply-brand')
    expect(trigger?.textContent).toBe('Atelier Privé')
    await act(async () => trigger?.click())
    const options = [...container.querySelectorAll<HTMLButtonElement>('.brand-option')]
    expect(options.filter((option) => option.textContent?.toLowerCase() === 'atelier privé')).toHaveLength(1)
    expect(options.find((option) => option.textContent === 'Atelier Privé')?.getAttribute('aria-pressed')).toBe('true')
    await act(async () => container.querySelector<HTMLButtonElement>('.brand-selection-view .color-selection-back')?.click())
    await act(async () => container.querySelector<HTMLButtonElement>('.sheet-submit')?.click())
    expect(JSON.parse(localStorage.getItem(INVENTORY_STORAGE_KEY) ?? '[]')[1].brand).toBe('Atelier Privé')
  })

  it('cancels the brand view without changing the form, scroll position or selection', async () => {
    localStorage.setItem(INVENTORY_STORAGE_KEY, JSON.stringify(mockSupplies))
    await render()
    await act(async () => container.querySelector<HTMLButtonElement>('[data-supply-id]')?.click())
    await act(async () => container.querySelector<HTMLButtonElement>('.detail-edit')?.click())
    await setField('#supply-name', 'Brouillon')
    const scroll = container.querySelector<HTMLDivElement>('.sheet-content')
    if (!scroll) throw new Error('Sheet content missing')
    scroll.scrollTop = 90
    const trigger = container.querySelector<HTMLButtonElement>('#supply-brand')
    const original = trigger?.textContent
    await act(async () => trigger?.click())
    expect(container.querySelector('.brand-selection-view')).not.toBeNull()
    expect(scroll.scrollTop).toBe(0)
    expect(document.activeElement).toBe(container.querySelector('.brand-selection-view .color-selection-back'))
    expect(document.activeElement).not.toBe(container.querySelector('#brand-search'))
    await setField('#brand-search', 'Mungyo')
    await act(async () => container.querySelector('[role="dialog"]')?.dispatchEvent(
      new KeyboardEvent('keydown', { bubbles: true, key: 'Escape' }),
    ))
    expect(container.querySelector('.brand-selection-view')).toBeNull()
    expect(trigger?.textContent).toBe(original)
    expect(document.activeElement).toBe(trigger)
    expect(scroll.scrollTop).toBe(90)
    expect(container.querySelector<HTMLInputElement>('#supply-name')?.value).toBe('Brouillon')
  })

  it('edits the selected pastel, preserves its identity and restores detail and inventory focus', async () => {
    localStorage.setItem(INVENTORY_STORAGE_KEY, JSON.stringify(mockSupplies))
    await render()
    const original = mockSupplies[0]
    const card = container.querySelector<HTMLButtonElement>(`[data-supply-id="${original.id}"]`)
    await act(async () => card?.click())
    const edit = container.querySelector<HTMLButtonElement>('.detail-edit')
    await act(async () => edit?.click())
    expect(container.querySelector<HTMLInputElement>('#supply-name')?.value).toBe(original.name)
    expect(container.querySelector<HTMLInputElement>('[aria-label="Pourcentage restant"]')?.value).toBe(String(original.wearLevel))
    await setField('#supply-name', 'Nouvelle teinte')
    await act(async () => container.querySelector<HTMLButtonElement>('.sheet-color')?.click())
    expect(container.querySelector<HTMLInputElement>('#supply-hex')?.value).toBe(original.hexColor)
    await setField('#supply-hex', '#FFFFFF')
    await act(async () => container.querySelector<HTMLButtonElement>('.color-selection-submit')?.click())
    await setField('#supply-reference', 'ABC')
    await setField('#supply-notes', 'Note modifiée')
    await act(async () => container.querySelector<HTMLButtonElement>('.sheet-submit')?.click())
    expect(container.querySelector('.detail-information h1')?.textContent).toBe('Nouvelle teinte')
    expect(document.activeElement).toBe(edit)
    const saved = JSON.parse(localStorage.getItem(INVENTORY_STORAGE_KEY) ?? '[]')
      .find((item: { id: string }) => item.id === original.id)
    expect(saved).toMatchObject({ ...original, name: 'Nouvelle teinte', hexColor: '#FFFFFF', reference: 'ABC', notes: 'Note modifiée' })
    await act(async () => container.querySelector<HTMLButtonElement>('.detail-back')?.click())
    expect(document.activeElement?.getAttribute('data-supply-id')).toBe(original.id)
  })

  it('opens from the FAB and cancels without saving on Escape', async () => {
    localStorage.setItem(INVENTORY_STORAGE_KEY, JSON.stringify(mockSupplies))
    await render()
    const fab = container.querySelector<HTMLButtonElement>('.add-fab')
    await act(async () => fab?.click())
    await setField('#supply-name', 'Non enregistré')
    await act(async () => container.querySelector('[role="dialog"]')?.dispatchEvent(
      new KeyboardEvent('keydown', { bubbles: true, key: 'Escape' }),
    ))
    expect(container.querySelector('[role="dialog"]')).toBeNull()
    expect(document.activeElement).toBe(fab)
    expect(JSON.parse(localStorage.getItem(INVENTORY_STORAGE_KEY) ?? '[]')).toEqual(mockSupplies)
  })

  it('syncs circular pointer and keyboard controls with HEX within the dedicated view', async () => {
    await render()
    await act(async () => container.querySelector<HTMLButtonElement>('.welcome-cta')?.click())
    await act(async () => container.querySelector<HTMLButtonElement>('.sheet-color')?.click())
    expect(container.querySelector('input[type="color"]')).toBeNull()
    expect(container.querySelector('#supply-notes')).not.toBeNull()
    await setField('#supply-hex', '#FF0000')
    const ring = container.querySelector<HTMLDivElement>('.picker-hue')
    const disk = container.querySelector<HTMLDivElement>('.picker-disk')
    if (!ring || !disk) throw new Error('Circular picker missing')
    for (const target of [ring, disk]) {
      target.getBoundingClientRect = () => new DOMRect(0, 0, 200, 200)
      target.setPointerCapture = vi.fn()
      target.releasePointerCapture = vi.fn()
    }
    const pointer = (target: HTMLElement, type: string, x: number, y: number, id = 1) => {
      const event = new MouseEvent(type, { bubbles: true, cancelable: true, button: 0, clientX: x, clientY: y })
      Object.defineProperties(event, { isPrimary: { value: true }, pointerId: { value: id } })
      target.dispatchEvent(event)
      return event
    }
    await act(async () => { pointer(ring, 'pointerdown', 100, 200) })
    expect(container.querySelector<HTMLInputElement>('#supply-hex')?.value).toBe('#00FFFF')
    await act(async () => { pointer(ring, 'pointermove', 0, 100, 2) })
    expect(container.querySelector<HTMLInputElement>('#supply-hex')?.value).toBe('#00FFFF')
    await act(async () => { pointer(ring, 'pointerup', 100, 200) })
    await act(async () => { pointer(disk, 'pointerdown', 100, 100) })
    expect(container.querySelector<HTMLInputElement>('#supply-hex')?.value).toBe('#408080')
    await act(async () => { pointer(disk, 'pointermove', 400, 100) })
    expect(container.querySelector<HTMLInputElement>('#supply-hex')?.value).toBe('#008080')
    await act(async () => { pointer(disk, 'pointercancel', 400, 100) })
    await act(async () => { pointer(disk, 'pointermove', 100, 100) })
    expect(container.querySelector<HTMLInputElement>('#supply-hex')?.value).toBe('#008080')
    await setField('#supply-hex', '#00FF00')
    expect(ring.getAttribute('aria-valuenow')).toBe('120')
    await act(async () => ring.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: 'Home' })))
    expect(container.querySelector<HTMLInputElement>('#supply-hex')?.value).toBe('#FF0000')
    await setField('[aria-label="Saturation"]', '0')
    expect(container.querySelector<HTMLInputElement>('#supply-hex')?.value).toBe('#FFFFFF')
    await act(async () => ring.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: 'ArrowRight', shiftKey: true })))
    expect(ring.getAttribute('aria-valuenow')).toBe('10')
    await setField('[aria-label="Saturation"]', '100')
    expect(container.querySelector<HTMLInputElement>('#supply-hex')?.value).toBe('#FF2B00')
    await act(async () => disk.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: 'ArrowDown', shiftKey: true })))
    expect(container.querySelector<HTMLInputElement>('[aria-label="Luminosité"]')?.value).toBe('90')
    expect(container.querySelector('[role="dialog"]')).not.toBeNull()
    expect(container.querySelector('#supply-notes')?.closest('[hidden]')).not.toBeNull()
    await act(async () => container.querySelector<HTMLButtonElement>('.color-selection-submit')?.click())
    expect(container.querySelector('.circular-picker')).toBeNull()
    expect(container.querySelector('#supply-notes')?.closest('[hidden]')).toBeNull()
    expect(container.querySelector('.sheet-color')?.textContent).toBe('Couleur identifiée')
  })

  it('initializes the edit picker from the saved color and persists picker changes', async () => {
    const original = { ...mockSupplies[0], hexColor: '#0000FF' }
    localStorage.setItem(INVENTORY_STORAGE_KEY, JSON.stringify([original]))
    await render()
    await act(async () => container.querySelector<HTMLButtonElement>('[data-supply-id]')?.click())
    await act(async () => container.querySelector<HTMLButtonElement>('.detail-edit')?.click())
    await act(async () => container.querySelector<HTMLButtonElement>('.sheet-color')?.click())
    expect(container.querySelector('.picker-hue')?.getAttribute('aria-valuenow')).toBe('240')
    await setField('#supply-hex', '#12')
    expect(container.querySelector('.picker-hue')?.getAttribute('aria-valuenow')).toBe('240')
    expect(container.querySelector<HTMLButtonElement>('.color-selection-submit')?.disabled).toBe(true)
    await setField('#supply-hex', '#0000FF')
    await setField('[aria-label="Saturation"]', '50')
    expect(container.querySelector<HTMLInputElement>('#supply-hex')?.value).toBe('#8080FF')
    await act(async () => container.querySelector<HTMLButtonElement>('.color-selection-submit')?.click())
    await act(async () => container.querySelector<HTMLButtonElement>('.sheet-submit')?.click())
    expect(JSON.parse(localStorage.getItem(INVENTORY_STORAGE_KEY) ?? '[]')).toEqual([
      { ...original, hexColor: '#8080FF' },
    ])
    expect(container.querySelector('.detail-page')).not.toBeNull()
  })

  it.each(['return', 'escape'])('discards a provisional color with %s and preserves form values, scroll and focus', async (action) => {
    const original = { ...mockSupplies[0], hexColor: '#0000FF' }
    localStorage.setItem(INVENTORY_STORAGE_KEY, JSON.stringify([original]))
    await render()
    await act(async () => container.querySelector<HTMLButtonElement>('[data-supply-id]')?.click())
    await act(async () => container.querySelector<HTMLButtonElement>('.detail-edit')?.click())
    await setField('#supply-name', 'Brouillon')
    await setField('#supply-notes', 'Notes conservées')
    const content = container.querySelector<HTMLDivElement>('.sheet-content')
    if (!content) throw new Error('Sheet content missing')
    content.scrollTop = 120
    const pill = container.querySelector<HTMLButtonElement>('.sheet-color')
    const initialBackground = pill?.style.backgroundColor
    await act(async () => pill?.click())
    expect(content.scrollTop).toBe(0)
    expect(document.activeElement).toBe(container.querySelector('.color-selection-back'))
    await setField('#supply-hex', '#FF0000')
    expect(pill?.style.backgroundColor).toBe(initialBackground)
    if (action === 'return') {
      await act(async () => container.querySelector<HTMLButtonElement>('.color-selection-back')?.click())
    } else {
      await act(async () => container.querySelector('[role="dialog"]')?.dispatchEvent(
        new KeyboardEvent('keydown', { bubbles: true, key: 'Escape' }),
      ))
    }
    expect(container.querySelector('.color-selection-view')).toBeNull()
    expect(container.querySelector('[role="dialog"]')).not.toBeNull()
    expect(document.activeElement).toBe(pill)
    expect(content.scrollTop).toBe(120)
    expect(container.querySelector<HTMLInputElement>('#supply-name')?.value).toBe('Brouillon')
    expect(container.querySelector<HTMLTextAreaElement>('#supply-notes')?.value).toBe('Notes conservées')
    await act(async () => pill?.click())
    expect(container.querySelector<HTMLInputElement>('#supply-hex')?.value).toBe('#0000FF')
    expect(JSON.parse(localStorage.getItem(INVENTORY_STORAGE_KEY) ?? '[]')).toEqual([original])
  })

  it('keeps an unconfirmed first color empty and traps keyboard focus in the selection view', async () => {
    await render()
    await act(async () => container.querySelector<HTMLButtonElement>('.welcome-cta')?.click())
    const pill = container.querySelector<HTMLButtonElement>('.sheet-color')
    expect(container.querySelector('.circular-picker')).toBeNull()
    expect(container.querySelector('#supply-hex')).toBeNull()
    await act(async () => pill?.click())
    expect(container.querySelector<HTMLInputElement>('#supply-hex')?.value).toBe('#418182')
    const preview = container.querySelector<HTMLDivElement>('.color-selection-preview')
    expect(preview?.textContent).toBe('')
    expect(preview?.style.backgroundColor).toBe('rgb(65, 129, 130)')
    expect(preview?.getAttribute('aria-label')).toBe('Aperçu de la couleur #418182')
    expect(container.querySelector('.picker-hue')?.getAttribute('aria-valuenow')).toBe('181')
    expect(container.querySelector<HTMLInputElement>('[aria-label="Saturation"]')?.value).toBe('50')
    expect(container.querySelector<HTMLInputElement>('[aria-label="Luminosité"]')?.value).toBe('51')
    const marker = container.querySelector<HTMLElement>('.picker-disk .picker-marker')
    expect(marker?.style.left).toBe('50%')
    expect(parseFloat(marker?.style.top ?? '')).toBeCloseTo(49.02, 2)
    expect(marker?.style.backgroundColor).toBe('rgb(65, 129, 130)')
    const back = container.querySelector<HTMLButtonElement>('.color-selection-back')
    const confirm = container.querySelector<HTMLButtonElement>('.color-selection-submit')
    await act(async () => back?.dispatchEvent(
      new KeyboardEvent('keydown', { bubbles: true, key: 'Tab', shiftKey: true }),
    ))
    expect(document.activeElement).toBe(confirm)
    await act(async () => confirm?.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: 'Tab' })))
    expect(document.activeElement).toBe(back)
    await setField('#supply-hex', '#00FF00')
    await act(async () => back?.click())
    expect(pill?.textContent).toBe('Identifier la couleur')
    expect(container.querySelector<HTMLButtonElement>('.sheet-submit')?.disabled).toBe(true)
  })

  it('syncs short and long HEX with the live preview without overwriting incomplete typing', async () => {
    await render()
    await act(async () => container.querySelector<HTMLButtonElement>('.welcome-cta')?.click())
    await setField('#supply-name', 'Vert')
    await selectBrand('other')
    await setField('#supply-other-brand', 'Maison')
    await act(async () => container.querySelector<HTMLButtonElement>('.sheet-color')?.click())
    const field = container.querySelector<HTMLInputElement>('#supply-hex')
    field?.focus()
    const preview = container.querySelector<HTMLDivElement>('.color-selection-preview')
    const ring = container.querySelector('.picker-hue')
    await setField('#supply-hex', '#0f0')
    expect(field?.value).toBe('#0f0')
    expect(document.activeElement).toBe(field)
    expect(preview?.textContent).toBe('')
    expect(preview?.getAttribute('aria-label')).toBe('Aperçu de la couleur #00FF00')
    expect(preview?.style.backgroundColor).toBe('rgb(0, 255, 0)')
    expect(ring?.getAttribute('aria-valuenow')).toBe('120')
    expect(container.querySelector<HTMLInputElement>('[aria-label="Saturation"]')?.value).toBe('100')
    expect(container.querySelector<HTMLInputElement>('[aria-label="Luminosité"]')?.value).toBe('100')
    await setField('#supply-hex', '#0000ff')
    expect(field?.value).toBe('#0000ff')
    expect(preview?.getAttribute('aria-label')).toBe('Aperçu de la couleur #0000FF')
    expect(ring?.getAttribute('aria-valuenow')).toBe('240')
    const diskMarker = container.querySelector<HTMLElement>('.picker-disk .picker-marker')
    const position = diskMarker?.getAttribute('style')
    for (const incomplete of ['#0000f', '#XYZ', '']) {
      await setField('#supply-hex', incomplete)
      expect(field?.value).toBe(incomplete)
      expect(preview?.getAttribute('aria-label')).toBe('Aperçu de la couleur #0000FF')
      expect(ring?.getAttribute('aria-valuenow')).toBe('240')
      expect(diskMarker?.getAttribute('style')).toBe(position)
      expect(container.querySelector<HTMLButtonElement>('.color-selection-submit')?.disabled).toBe(true)
    }
    await setField('[aria-label="Saturation"]', '50')
    expect(field?.value).toBe('#8080FF')
    expect(preview?.getAttribute('aria-label')).toBe('Aperçu de la couleur #8080FF')
    expect(preview?.style.backgroundColor).toBe('rgb(128, 128, 255)')
    await act(async () => ring?.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: 'Home' })))
    expect(field?.value).toBe('#FF8080')
    expect(preview?.getAttribute('aria-label')).toBe('Aperçu de la couleur #FF8080')
    expect(preview?.style.backgroundColor).toBe('rgb(255, 128, 128)')
    expect(container.textContent).not.toContain('Anneau : teinte.')
    expect(container.textContent).not.toContain('Format : # suivi')
    await setField('#supply-hex', '#abc')
    await act(async () => container.querySelector<HTMLButtonElement>('.color-selection-submit')?.click())
    await act(async () => container.querySelector<HTMLButtonElement>('.sheet-submit')?.click())
    expect(JSON.parse(localStorage.getItem(INVENTORY_STORAGE_KEY) ?? '[]')[0].hexColor).toBe('#AABBCC')
  })
})
