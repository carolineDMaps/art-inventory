import { describe, expect, it } from 'vitest'
import type { ArtSupply } from '../types/artSupply'
import { sortByNuance } from './sortByNuance'

const supply = (id: string, hexColor: string): ArtSupply => ({
  id,
  medium: 'Oil pastel',
  name: id,
  brand: 'Test',
  hexColor,
  wearLevel: 100,
  createdAt: '2026-01-01T00:00:00.000Z',
})

describe('sortByNuance', () => {
  it('places neutral colours after chromatic colours', () => {
    const sorted = sortByNuance([
      supply('white', '#FFFFFF'),
      supply('red', '#FF0000'),
      supply('gray', '#808080'),
    ])

    expect(sorted.map((item) => item.id)).toEqual(['red', 'gray', 'white'])
  })
})
