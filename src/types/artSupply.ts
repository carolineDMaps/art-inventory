export interface ArtSupply {
  id: string
  medium: string
  name: string
  brand: string
  reference?: string
  hexColor: string
  wearLevel: number
  notes?: string
  createdAt: string
}

export const DEFAULT_MEDIUM = 'Oil pastel'

export function createArtSupply(
  supply: Omit<ArtSupply, 'medium'> & { medium?: string },
): ArtSupply {
  return {
    ...supply,
    medium: supply.medium ?? DEFAULT_MEDIUM,
  }
}
