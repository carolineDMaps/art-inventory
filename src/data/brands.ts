export const OIL_PASTEL_BRANDS = [
  'Sennelier',
  "Caran d'Ache",
  'Mungyo',
  'Holbein',
  'Sakura',
  'Pentel',
  'Faber-Castell',
  'Paul Rubens',
  'Van Gogh',
] as const

const brandKey = (brand: string) => brand.trim().replace(/\s+/g, ' ').replace(/[’‘]/g, "'").toLocaleLowerCase('fr')

export function getBrandOptions(brands: string[], currentBrand?: string): string[] {
  const options = new Map<string, { name: string; count: number; order: number }>()

  const add = (name: string, count: number) => {
    const trimmed = name.trim()
    const key = brandKey(trimmed)
    if (!key) return
    const existing = options.get(key)
    if (existing) existing.count += count
    else options.set(key, { name: trimmed, count, order: options.size })
  }

  if (currentBrand) add(currentBrand, 0)
  brands.forEach((brand) => add(brand, 1))
  OIL_PASTEL_BRANDS.forEach((brand) => add(brand, 0))

  return [...options.values()]
    .sort((a, b) => b.count - a.count || a.order - b.order)
    .map(({ name }) => name)
}
