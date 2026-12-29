import { describe, expect, it } from 'vitest'
import { mockSupplies } from '../data/mockSupplies'
import {
  createInventoryBackup,
  mergeSuppliesById,
  parseInventoryBackup,
} from './inventoryBackup'

describe('inventory JSON backup', () => {
  it('creates a versioned export with its timestamp and inventory', () => {
    const backup = createInventoryBackup(mockSupplies, '2026-12-29T10:00:00.000Z')

    expect(backup).toEqual({
      version: 1,
      exportedAt: '2026-12-29T10:00:00.000Z',
      supplies: mockSupplies,
    })
  })

  it('validates and reads a valid backup', () => {
    const payload = createInventoryBackup(mockSupplies)

    expect(parseInventoryBackup(JSON.stringify(payload))).toEqual(mockSupplies)
  })

  it.each([
    ['malformed JSON', '{'],
    ['unsupported version', JSON.stringify({ version: 2, exportedAt: '2026-01-01', supplies: [] })],
    ['missing inventory', JSON.stringify({ version: 1, exportedAt: '2026-01-01' })],
    [
      'invalid supply',
      JSON.stringify({
        version: 1,
        exportedAt: '2026-01-01',
        supplies: [{ ...mockSupplies[0], wearLevel: 101 }],
      }),
    ],
  ])('rejects %s with a clear error', (_description, contents) => {
    expect(() => parseInventoryBackup(contents)).toThrow()
  })

  it('merges by ID, replacing matching records and appending new records', () => {
    const current = [mockSupplies[0], mockSupplies[1]]
    const imported = [
      { ...mockSupplies[1], name: 'Updated name' },
      { ...mockSupplies[2], id: 'new-id' },
    ]

    expect(mergeSuppliesById(current, imported)).toEqual([
      mockSupplies[0],
      { ...mockSupplies[1], name: 'Updated name' },
      { ...mockSupplies[2], id: 'new-id' },
    ])
    expect(mergeSuppliesById(current, [])).toEqual(current)
  })
})
