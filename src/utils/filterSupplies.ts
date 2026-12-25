import type { ArtSupply } from '../types/artSupply'

export function filterSupplies(supplies: ArtSupply[], query: string): ArtSupply[] {
  const normalizedQuery = query.trim().toLocaleLowerCase()
  if (!normalizedQuery) return supplies

  return supplies.filter((supply) =>
    [supply.name, supply.brand, supply.reference]
      .some((value) => value?.toLocaleLowerCase().includes(normalizedQuery)),
  )
}
