import Phaser from 'phaser'
import { SceneKeys } from './scene-keys.ts'
import { createTitleMenuOptions, type TitleMenuOption } from './title-menu.ts'

export class TitleScene extends Phaser.Scene {
  constructor() {
    super(SceneKeys.Title)
  }

  create(): void {
    this.add
      .text(160, 50, 'PROJECT TWO WORLDS', {
        color: '#f8fafc',
        fontFamily: 'monospace',
        fontSize: '12px',
      })
      .setOrigin(0.5)

    const options = createTitleMenuOptions(false)
    let selectedIndex = options.findIndex((option) => !option.disabled)
    const optionTexts = options.map((option, index) =>
      this.add
        .text(160, 90 + index * 18, option.label, {
          color: option.disabled ? '#64748b' : '#cbd5e1',
          fontFamily: 'monospace',
          fontSize: '10px',
        })
        .setOrigin(0.5)
        .setInteractive(),
    )

    const renderSelection = (): void => {
      optionTexts.forEach((text, index) => {
        text.setColor(
          options[index]?.disabled
            ? '#64748b'
            : index === selectedIndex
              ? '#f8fafc'
              : '#cbd5e1',
        )
        text.setText(
          index === selectedIndex
            ? `> ${options[index]?.label}`
            : options[index]?.label,
        )
      })
    }

    const moveSelection = (direction: number): void => {
      for (let attempt = 0; attempt < options.length; attempt++) {
        selectedIndex =
          (selectedIndex + direction + options.length) % options.length
        if (!options[selectedIndex]?.disabled) break
      }
      renderSelection()
    }

    this.input.keyboard?.on('keydown-UP', () => moveSelection(-1))
    this.input.keyboard?.on('keydown-W', () => moveSelection(-1))
    this.input.keyboard?.on('keydown-DOWN', () => moveSelection(1))
    this.input.keyboard?.on('keydown-S', () => moveSelection(1))
    this.input.keyboard?.on('keydown-ENTER', () => {
      const option = options[selectedIndex] as TitleMenuOption | undefined
      if (option?.id === 'new-game') {
        this.registry.set('titleChoice', 'new-game')
        this.scene.start(SceneKeys.CharacterCreation)
      }
    })

    optionTexts.forEach((text, index) => {
      text.on('pointerover', () => {
        if (!options[index]?.disabled) {
          selectedIndex = index
          renderSelection()
        }
      })
      text.on('pointerup', () => {
        if (!options[index]?.disabled) {
          selectedIndex = index
          this.registry.set('titleChoice', options[index]?.id)
          if (options[index]?.id === 'new-game') {
            this.scene.start(SceneKeys.CharacterCreation)
          }
        }
      })
    })

    renderSelection()
  }
}
