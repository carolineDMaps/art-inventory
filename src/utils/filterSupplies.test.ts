import { describe, expect, it } from 'vitest'
import { mockSupplies } from '../data/mockSupplies'
import { filterSupplies } from './filterSupplies'

describe('filterSupplies', () => {
  it('searches names, brands, and references without case sensitivity', () => {
    expect(filterSupplies(mockSupplies, 'VELVET').map(({ name }) => name)).toEqual(['Velvet Purple'])
    expect(filterSupplies(mockSupplies, 'sennelier')).toHaveLength(3)
    expect(filterSupplies(mockSupplies, '7500.042').map(({ name }) => name)).toEqual(['Velvet Purple'])
  })

  it('returns all supplies when the query is blank', () => {
    expect(filterSupplies(mockSupplies, '  ')).toHaveLength(mockSupplies.length)
  })
})
