import { useEffect, useState } from 'react'
import { mockSupplies } from '../data/mockSupplies'
import type { ArtSupply } from '../types/artSupply'

export const INVENTORY_STORAGE_KEY = 'art-inventory:supplies'

function readSupplies(): ArtSupply[] {
  if (typeof window === 'undefined') return mockSupplies

  const stored = window.localStorage.getItem(INVENTORY_STORAGE_KEY)
  if (stored === null) {
    window.localStorage.setItem(INVENTORY_STORAGE_KEY, JSON.stringify(mockSupplies))
    return mockSupplies
  }

  try {
    const parsed = JSON.parse(stored)
    return Array.isArray(parsed) ? parsed : mockSupplies
  } catch {
    return mockSupplies
  }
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
