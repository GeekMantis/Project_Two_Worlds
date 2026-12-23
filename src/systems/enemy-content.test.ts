import { describe, expect, it } from 'vitest'
import enemyContent from '../data/enemies.json'
import { isEnemyContent } from './enemy-content'

describe('enemy content', () => {
  it('defines two standard enemies and a stronger boss', () => {
    expect(isEnemyContent(enemyContent)).toBe(true)
    expect(enemyContent.filter((enemy) => enemy.ai !== 'boss')).toHaveLength(2)
    const boss = enemyContent.find((enemy) => enemy.ai === 'boss')
    expect(boss?.id).toBe('echo-warden')
    expect(boss?.stats.maxHp).toBeGreaterThan(2 * enemyContent[0].stats.maxHp)
  })

  it('rejects duplicate ids and invalid combat stats', () => {
    expect(isEnemyContent([enemyContent[0], enemyContent[0]])).toBe(false)
    expect(
      isEnemyContent([
        { ...enemyContent[0], stats: { ...enemyContent[0].stats, maxHp: 0 } },
      ]),
    ).toBe(false)
  })
})
