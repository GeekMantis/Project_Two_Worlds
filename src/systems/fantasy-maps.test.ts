import { describe, expect, it } from 'vitest'
import mapContent from '../data/fantasy-maps.json'
import { getFantasyMap, isFantasyMapContent } from './fantasy-maps'

describe('fantasy maps', () => {
  it('validates village and dungeon maps with encounter references', () => {
    expect(isFantasyMapContent(mapContent)).toBe(true)
    expect(getFantasyMap('hearthmead-village')?.name).toBe('Hearthmead')
    expect(getFantasyMap('ashen-archive-dungeon')?.encounters).toHaveLength(2)
  })

  it('rejects blocked starts, malformed terrain, and duplicate map ids', () => {
    const [village] = mapContent
    expect(
      isFantasyMapContent([{ ...village, playerStart: { x: 0, y: 0 } }]),
    ).toBe(false)
    expect(isFantasyMapContent([{ ...village, terrain: ['short'] }])).toBe(
      false,
    )
    expect(isFantasyMapContent([village, village])).toBe(false)
  })
})
