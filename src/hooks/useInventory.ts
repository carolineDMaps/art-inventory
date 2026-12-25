import { useEffect, useState } from 'react'
import { mockSupplies } from '../data/mockSupplies'
import type { ArtSupply } from '../types/artSupply'

export const INVENTORY_STORAGE_KEY = 'art-inventory:supplies'

export const DEMO_QUERY_PARAM = 'demo'

function parseStored(stored: string | null): ArtSupply[] {
  if (stored === null) return []
  try {
    const parsed = JSON.parse(stored)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

// A fresh install starts empty (welcome screen); `?demo` seeds the sample pastels when the inventory is empty.
function readSupplies(): ArtSupply[] {
  if (typeof window === 'undefined') return []

  const supplies = parseStored(window.localStorage.getItem(INVENTORY_STORAGE_KEY))
  const isDemo = new URLSearchParams(window.location.search).has(DEMO_QUERY_PARAM)
  return supplies.length === 0 && isDemo ? mockSupplies : supplies
}

export function useInventory() {
  const [supplies, setSupplies] = useState<ArtSupply[]>(readSupplies)

  useEffect(() => {
    window.localStorage.setItem(INVENTORY_STORAGE_KEY, JSON.stringify(supplies))
  }, [supplies])

  return {
    supplies,
    setSupplies,
  }
}
