import { createArtSupply, type ArtSupply } from '../types/artSupply'

export const mockSupplies: ArtSupply[] = [
  createArtSupply({ id: 'pastel-salmon-pink', name: 'Salmon Pink', brand: 'Sennelier', reference: '231', hexColor: '#F29A8E', wearLevel: 88, createdAt: '2026-01-01T00:00:00.000Z' }),
  createArtSupply({ id: 'pastel-indian-red', name: 'Indian Red', brand: 'Sennelier', reference: '211', hexColor: '#C65D57', wearLevel: 72, createdAt: '2026-01-01T00:00:00.000Z' }),
  createArtSupply({ id: 'pastel-light-pink', name: 'Light Pink', brand: 'PanPastel', reference: '340.1', hexColor: '#F1C1C7', wearLevel: 95, createdAt: '2026-01-01T00:00:00.000Z' }),
  createArtSupply({ id: 'pastel-velvet-purple', name: 'Velvet Purple', brand: "Caran d'Ache", reference: '7500.042', hexColor: '#5B128A', wearLevel: 64, createdAt: '2026-01-01T00:00:00.000Z' }),
  createArtSupply({ id: 'pastel-aubergine', name: 'Aubergine', brand: 'Holbein', reference: 'OP220', hexColor: '#4A235A', wearLevel: 81, createdAt: '2026-01-01T00:00:00.000Z' }),
  createArtSupply({ id: 'pastel-cobalt-blue', name: 'Cobalt Blue', brand: 'Mungyo', reference: '112', hexColor: '#315B9A', wearLevel: 76, createdAt: '2026-01-01T00:00:00.000Z' }),
  createArtSupply({ id: 'pastel-opale-green', name: 'Opale Green', brand: 'Sennelier', reference: '953', hexColor: '#9CC7B6', wearLevel: 58, createdAt: '2026-01-01T00:00:00.000Z' }),
  createArtSupply({ id: 'pastel-lemon-grass', name: 'Lemon Grass', brand: 'Neopastel', reference: '234', hexColor: '#C9C96A', wearLevel: 69, createdAt: '2026-01-01T00:00:00.000Z' }),
]
