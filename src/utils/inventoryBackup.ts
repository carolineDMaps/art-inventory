import type { ArtSupply } from '../types/artSupply'

export interface InventoryBackup {
  version: 1
  exportedAt: string
  supplies: ArtSupply[]
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0
}

export function createInventoryBackup(
  supplies: ArtSupply[],
  exportedAt = new Date().toISOString(),
): InventoryBackup {
  return { version: 1, exportedAt, supplies }
}

export function parseInventoryBackup(contents: string): ArtSupply[] {
  let parsed: unknown
  try {
    parsed = JSON.parse(contents)
  } catch {
    throw new Error('Le fichier ne contient pas un JSON valide.')
  }

  if (
    !isRecord(parsed)
    || parsed.version !== 1
    || typeof parsed.exportedAt !== 'string'
    || !Number.isFinite(Date.parse(parsed.exportedAt))
    || !Array.isArray(parsed.supplies)
  ) {
    throw new Error('Format invalide : le fichier doit contenir version 1, exportedAt et supplies.')
  }

  const ids = new Set<string>()
  const supplies = parsed.supplies.map((item, index): ArtSupply => {
    if (
      !isRecord(item)
      || !isNonEmptyString(item.id)
      || !isNonEmptyString(item.medium)
      || !isNonEmptyString(item.name)
      || !isNonEmptyString(item.brand)
      || typeof item.hexColor !== 'string'
      || !/^#[\da-f]{6}$/i.test(item.hexColor)
      || typeof item.wearLevel !== 'number'
      || !Number.isFinite(item.wearLevel)
      || item.wearLevel < 0
      || item.wearLevel > 100
      || !isNonEmptyString(item.createdAt)
      || !Number.isFinite(Date.parse(item.createdAt))
      || (item.reference !== undefined && typeof item.reference !== 'string')
      || (item.notes !== undefined && typeof item.notes !== 'string')
    ) {
      throw new Error(`Couleur invalide à la position ${index + 1} : vérifiez ses champs et sa couleur HEX.`)
    }

    if (ids.has(item.id)) {
      throw new Error(`Identifiant en double dans le fichier : ${item.id}.`)
    }
    ids.add(item.id)

    return {
      id: item.id,
      medium: item.medium,
      name: item.name,
      brand: item.brand,
      ...(item.reference === undefined ? {} : { reference: item.reference }),
      hexColor: item.hexColor,
      wearLevel: item.wearLevel,
      ...(item.notes === undefined ? {} : { notes: item.notes }),
      createdAt: item.createdAt,
    }
  })

  return supplies
}

export function mergeSuppliesById(
  current: ArtSupply[],
  imported: ArtSupply[],
): ArtSupply[] {
  const merged = [...current]
  const indexById = new Map(current.map((supply, index) => [supply.id, index]))

  for (const supply of imported) {
    const existingIndex = indexById.get(supply.id)
    if (existingIndex === undefined) {
      indexById.set(supply.id, merged.length)
      merged.push(supply)
    } else {
      merged[existingIndex] = supply
    }
  }

  return merged
}
