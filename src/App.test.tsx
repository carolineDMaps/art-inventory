// @vitest-environment jsdom
import { act, type ComponentPropsWithoutRef, type ReactNode } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import { mockSupplies } from './data/mockSupplies'
import { INVENTORY_STORAGE_KEY } from './hooks/useInventory'
import { WELCOME_STORAGE_KEY } from './hooks/useWelcomeScreen'

vi.mock('framer-motion', async () => {
  const { createElement, Fragment } = await import('react')
  type MotionProps = ComponentPropsWithoutRef<'div'> & {
    animate?: unknown
    exit?: unknown
    initial?: unknown
    layout?: unknown
    transition?: unknown
  }
  const element = (tag: 'div' | 'article') => ({
    children,
    animate,
    exit,
    initial,
    layout,
    transition,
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

  it('shows on first open and stays dismissed after the CTA', async () => {
    await renderApp()
    expect(container.querySelector('.welcome-page')).not.toBeNull()
    expect(container.querySelectorAll('.welcome-card')).toHaveLength(3)

    await clickButton('Ajouter ma 1ère couleur')
    expect(container.querySelector('.welcome-page')).toBeNull()
    expect(container.querySelector('.empty-state')).not.toBeNull()
    expect(localStorage.getItem(WELCOME_STORAGE_KEY)).toBe('true')

    await remount()
    expect(container.querySelector('.welcome-page')).toBeNull()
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
