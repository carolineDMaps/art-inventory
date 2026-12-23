import { describe, expect, it } from 'vitest'
import { getContrastColor, getRelativeLuminance } from './contrast'

describe('getContrastColor', () => {
  it('returns white for a dark background', () => {
    expect(getContrastColor('#000000')).toBe('#FFFFFF')
    expect(getContrastColor('#5B128A')).toBe('#FFFFFF')
  })

  it('returns charcoal for a light background', () => {
    expect(getContrastColor('#FFFFFF')).toBe('#18181B')
    expect(getContrastColor('#F5F2ED')).toBe('#18181B')
  })

  it('computes WCAG relative luminance', () => {
    expect(getRelativeLuminance('#000000')).toBe(0)
    expect(getRelativeLuminance('#FFFFFF')).toBe(1)
  })
})
