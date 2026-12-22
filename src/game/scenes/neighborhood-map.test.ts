import { describe, expect, it } from 'vitest'
import neighborhoodMap from '../../../public/assets/real-world-neighborhood.json'

describe('Real-World neighborhood map content', () => {
  const ground = neighborhoodMap.layers.find((layer) => layer.name === 'Ground')
  const locationsLayer = neighborhoodMap.layers.find(
    (layer) => layer.name === 'Locations',
  )

  it('contains a complete grid using only defined tiles', () => {
    expect(neighborhoodMap.width).toBe(40)
    expect(neighborhoodMap.height).toBe(24)
    expect(ground?.data).toHaveLength(
      neighborhoodMap.width * neighborhoodMap.height,
    )
    expect(
      ground?.data.every(
        (gid) => Number.isInteger(gid) && gid >= 1 && gid <= 8,
      ),
    ).toBe(true)
  })

  it('connects the neighborhood streets across the river bridge', () => {
    if (!ground) throw new Error('Ground layer is required')
    const tileAt = (x: number, y: number) =>
      ground.data[y * neighborhoodMap.width + x]

    expect(tileAt(20, 4)).toBe(3)
    expect(tileAt(4, 11)).toBe(3)
    expect(tileAt(35, 11)).toBe(3)
    expect(tileAt(35, 5)).toBe(5)
    expect(tileAt(17, 8)).toBe(4)
    expect(tileAt(9, 5)).toBe(6)
  })

  it('places home, workplace, and shop within the map without overlap', () => {
    const locations = locationsLayer?.objects ?? []
    expect(locations.map((location) => [location.name, location.type])).toEqual(
      [
        ['Home', 'home'],
        ['Workplace', 'workplace'],
        ['Shop', 'shop'],
      ],
    )

    for (const [index, location] of locations.entries()) {
      expect(location.width).toBeGreaterThan(0)
      expect(location.height).toBeGreaterThan(0)
      expect(location.x).toBeGreaterThanOrEqual(0)
      expect(location.y).toBeGreaterThanOrEqual(0)
      expect(location.x + location.width).toBeLessThanOrEqual(
        neighborhoodMap.width * neighborhoodMap.tilewidth,
      )
      expect(location.y + location.height).toBeLessThanOrEqual(
        neighborhoodMap.height * neighborhoodMap.tileheight,
      )
      for (const other of locations.slice(index + 1)) {
        const overlaps =
          location.x < other.x + other.width &&
          location.x + location.width > other.x &&
          location.y < other.y + other.height &&
          location.y + location.height > other.y
        expect(overlaps).toBe(false)
      }
    }
  })
})
