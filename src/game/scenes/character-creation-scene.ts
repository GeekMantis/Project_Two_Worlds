import Phaser from 'phaser'
import backgroundsJson from '../../data/backgrounds.json'
import {
  getCompanionDefinitions,
  initializeCompanions,
} from '../../systems/companions.ts'
import { saveWorldState } from '../../systems/save-state.ts'
import {
  applyCharacterCreation,
  createDefaultWorldState,
} from '../../systems/world-state.ts'
import type { CharacterBackground } from '../../types/content.ts'
import {
  getNextBackgroundIndex,
  STARTING_TRAITS,
} from '../character-selection.ts'
import { SceneKeys } from './scene-keys.ts'

export class CharacterCreationScene extends Phaser.Scene {
  constructor() {
    super(SceneKeys.CharacterCreation)
  }

  create(): void {
    const backgrounds = backgroundsJson as CharacterBackground[]
    let selectedIndex = 0
    let step: 'background' | 'trait' = 'background'
    const backgroundOptions = backgrounds.map((background, index) =>
      this.add
        .text(160, 65 + index * 18, background.name, {
          color: '#cbd5e1',
          fontFamily: 'monospace',
          fontSize: '10px',
        })
        .setOrigin(0.5),
    )
    const traitOptions = STARTING_TRAITS.map((trait, index) =>
      this.add
        .text(160, 65 + index * 18, trait.name, {
          color: '#cbd5e1',
          fontFamily: 'monospace',
          fontSize: '10px',
        })
        .setVisible(false)
        .setOrigin(0.5),
    )
    const heading = this.add
      .text(160, 35, 'CHOOSE BACKGROUND', {
        color: '#f8fafc',
        fontFamily: 'monospace',
        fontSize: '12px',
      })
      .setOrigin(0.5)

    const renderSelection = (): void => {
      if (step === 'background') {
        backgroundOptions.forEach((text, index) => {
          text.setVisible(true)
          text.setColor(index === selectedIndex ? '#f8fafc' : '#cbd5e1')
          text.setText(
            index === selectedIndex
              ? `> ${backgrounds[index]?.name}`
              : backgrounds[index]?.name,
          )
        })
        traitOptions.forEach((text) => text.setVisible(false))
        heading.setText('CHOOSE BACKGROUND')
      } else {
        backgroundOptions.forEach((text) => text.setVisible(false))
        traitOptions.forEach((text, index) => {
          text.setVisible(true)
          text.setColor(index === selectedIndex ? '#f8fafc' : '#cbd5e1')
          text.setText(
            index === selectedIndex
              ? `> ${STARTING_TRAITS[index]?.name}`
              : STARTING_TRAITS[index]?.name,
          )
        })
        heading.setText('CHOOSE STARTING TRAIT')
      }
    }

    this.input.keyboard?.on('keydown-UP', () => {
      const total =
        step === 'background' ? backgrounds.length : STARTING_TRAITS.length
      selectedIndex = getNextBackgroundIndex(selectedIndex, -1, total)
      renderSelection()
    })
    this.input.keyboard?.on('keydown-DOWN', () => {
      const total =
        step === 'background' ? backgrounds.length : STARTING_TRAITS.length
      selectedIndex = getNextBackgroundIndex(selectedIndex, 1, total)
      renderSelection()
    })
    this.input.keyboard?.on('keydown-ENTER', () => {
      if (step === 'background') {
        const selected = backgrounds[selectedIndex]
        if (selected) {
          this.registry.set('characterBackground', selected.id)
          selectedIndex = 0
          step = 'trait'
          renderSelection()
        }
      } else {
        const selected = STARTING_TRAITS[selectedIndex]
        if (selected) {
          this.registry.set('startingTrait', selected.id)
          const backgroundId =
            this.registry.get('characterBackground')?.toString() ?? 'student'
          const background = backgrounds.find(
            (option) => option.id === backgroundId,
          )
          if (!background) {
            throw new Error(`Unknown character background: ${backgroundId}`)
          }
          const state = applyCharacterCreation(
            initializeCompanions(
              createDefaultWorldState(),
              getCompanionDefinitions(),
            ),
            backgroundId,
            selected.id,
            background.startingSkills,
          )
          saveWorldState(localStorage, state)
          this.scene.start(SceneKeys.Map)
        }
      }
    })

    renderSelection()
  }
}
