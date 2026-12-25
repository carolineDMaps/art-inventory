// @vitest-environment jsdom
import { act, type ComponentPropsWithoutRef, type ReactNode } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import { mockSupplies } from './data/mockSupplies'
import { INVENTORY_STORAGE_KEY } from './hooks/useInventory'
import { WELCOME_STORAGE_KEY } from './hooks/useWelcomeScreen'
import { getContrastColor } from './utils/contrast'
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
  const element = (tag: 'div' | 'article') => ({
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
    motion: { div: element('div'), article: element('article') },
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

    await openMenu()
    const items = [...container.querySelectorAll('[role="menuitem"]')].map((item) => item.textContent?.trim())
    expect(items).toEqual(['Inventaire', 'Welcome screen'])
    await clickButton('Inventaire')
    expect(container.querySelector('.welcome-page')).toBeNull()
    expect(container.querySelectorAll('.supply-card')).toHaveLength(mockSupplies.length)
    expect(JSON.parse(localStorage.getItem(INVENTORY_STORAGE_KEY) ?? '[]')).toHaveLength(mockSupplies.length)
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

  beforeEach(() => {
    Object.defineProperty(globalThis, 'IS_REACT_ACT_ENVIRONMENT', { configurable: true, value: true })
    localStorage.clear()
    window.history.replaceState(null, '', '/')
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
  })

  afterEach(async () => {
    await act(async () => root.unmount())
    container.remove()
    vi.restoreAllMocks()
  })

  it('validates and saves a new pastel from welcome, including its wear and notes', async () => {
    await render()
    await act(async () => container.querySelector<HTMLButtonElement>('.welcome-cta')?.click())
    const submit = container.querySelector<HTMLButtonElement>('.sheet-submit')
    expect(submit?.disabled).toBe(true)
    await setField('#supply-name', '  Bleu nuit  ')
    await setField('#supply-brand', '  Maison  ')
    await setField('#supply-hex', '#12XY00')
    expect(submit?.disabled).toBe(true)
    expect(container.querySelector('#supply-hex')?.getAttribute('aria-invalid')).toBe('true')
    await setField('#supply-hex', '#123456')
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
    expect(container.querySelector<HTMLInputElement>('#supply-hex')?.value).toBe(original.hexColor)
    expect(container.querySelector<HTMLInputElement>('[aria-label="Pourcentage restant"]')?.value).toBe(String(original.wearLevel))
    await setField('#supply-name', 'Nouvelle teinte')
    await setField('#supply-hex', '#FFFFFF')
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
})
