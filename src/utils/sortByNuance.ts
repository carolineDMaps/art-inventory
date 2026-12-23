import type { ArtSupply } from '../types/artSupply'

function hexToHsl(hex: string): { hue: number; saturation: number; lightness: number } {
  const normalized = hex.trim().replace(/^#/, '')
  if (!/^[0-9A-Fa-f]{6}$/.test(normalized)) {
    return { hue: 0, saturation: 0, lightness: 0 }
  }

  const [red, green, blue] = [0, 2, 4].map((offset) =>
    Number.parseInt(normalized.slice(offset, offset + 2), 16) / 255,
  )
  const max = Math.max(red, green, blue)
  const min = Math.min(red, green, blue)
  const delta = max - min
  const lightness = (max + min) / 2
  let saturation = 0
  let hue = 0

  if (delta !== 0) {
    saturation = delta / (1 - Math.abs(2 * lightness - 1))
    if (max === red) hue = 60 * (((green - blue) / delta) % 6)
    else if (max === green) hue = 60 * ((blue - red) / delta + 2)
    else hue = 60 * ((red - green) / delta + 4)
  }

  if (hue < 0) hue += 360
  return { hue, saturation: saturation * 100, lightness: lightness * 100 }
}

export function sortByNuance(supplies: ArtSupply[]): ArtSupply[] {
  return [...supplies].sort((left, right) => {
    const leftHsl = hexToHsl(left.hexColor)
    const rightHsl = hexToHsl(right.hexColor)
    const leftNeutral = leftHsl.saturation < 8
    const rightNeutral = rightHsl.saturation < 8

    if (leftNeutral !== rightNeutral) return leftNeutral ? 1 : -1
    if (leftNeutral) return leftHsl.lightness - rightHsl.lightness
    if (leftHsl.hue !== rightHsl.hue) return leftHsl.hue - rightHsl.hue
    return leftHsl.lightness - rightHsl.lightness
  })
}
