import Phaser from 'phaser'
import backgroundsJson from '../../data/backgrounds.json'
import type { CharacterBackground } from '../../types/content.ts'
import { getNextBackgroundIndex } from '../character-selection.ts'
import { SceneKeys } from './scene-keys.ts'

export class CharacterCreationScene extends Phaser.Scene {
  constructor() {
    super(SceneKeys.CharacterCreation)
  }

  create(): void {
    const backgrounds = backgroundsJson as CharacterBackground[]
    let selectedIndex = 0
    const options = backgrounds.map((background, index) =>
      this.add
        .text(160, 65 + index * 18, background.name, {
          color: '#cbd5e1',
          fontFamily: 'monospace',
          fontSize: '10px',
        })
        .setOrigin(0.5),
    )

    const renderSelection = (): void => {
      options.forEach((text, index) => {
        text.setColor(index === selectedIndex ? '#f8fafc' : '#cbd5e1')
        text.setText(
          index === selectedIndex
            ? `> ${backgrounds[index]?.name}`
            : backgrounds[index]?.name,
        )
      })
    }

    this.add
      .text(160, 35, 'CHOOSE BACKGROUND', {
        color: '#f8fafc',
        fontFamily: 'monospace',
        fontSize: '12px',
      })
      .setOrigin(0.5)

    this.input.keyboard?.on('keydown-UP', () => {
      selectedIndex = getNextBackgroundIndex(
        selectedIndex,
        -1,
        backgrounds.length,
      )
      renderSelection()
    })
    this.input.keyboard?.on('keydown-DOWN', () => {
      selectedIndex = getNextBackgroundIndex(
        selectedIndex,
        1,
        backgrounds.length,
      )
      renderSelection()
    })
    this.input.keyboard?.on('keydown-ENTER', () => {
      const selected = backgrounds[selectedIndex]
      if (selected) {
        this.registry.set('characterBackground', selected.id)
        this.scene.start(SceneKeys.Map)
      }
    })

    renderSelection()
  }
}
