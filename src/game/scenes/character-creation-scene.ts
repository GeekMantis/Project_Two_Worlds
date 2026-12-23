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
import { announceGameStatus } from '../accessible-ui.ts'
import {
  getNextBackgroundIndex,
  STARTING_TRAITS,
} from '../character-selection.ts'
import { loadGameSettings } from '../settings.ts'
import { SceneKeys } from './scene-keys.ts'

export class CharacterCreationScene extends Phaser.Scene {
  constructor() {
    super(SceneKeys.CharacterCreation)
  }

  create(): void {
    const settings = loadGameSettings(localStorage)
    this.events.once('shutdown', () =>
      this.input.keyboard?.removeAllListeners(),
    )
    const backgrounds = backgroundsJson as CharacterBackground[]
    let selectedIndex = 0
    let step: 'background' | 'trait' = 'background'
    this.cameras.main.setBackgroundColor(
      settings.highContrast ? '#000000' : '#101827',
    )
    this.add
      .rectangle(160, 90, 264, 132, 0x0f172a, 0.94)
      .setStrokeStyle(2, settings.highContrast ? 0xffffff : 0x64748b)
    this.add.rectangle(160, 47, 264, 2, 0xfbbf24)
    const backgroundOptions = backgrounds.map((background, index) =>
      this.add
        .text(160, 65 + index * 18, background.name, {
          color: settings.highContrast ? '#ffffff' : '#cbd5e1',
          fontFamily: 'monospace',
          fontSize: settings.largeText ? '11px' : '10px',
        })
        .setOrigin(0.5),
    )
    const traitOptions = STARTING_TRAITS.map((trait, index) =>
      this.add
        .text(160, 65 + index * 18, trait.name, {
          color: settings.highContrast ? '#ffffff' : '#cbd5e1',
          fontFamily: 'monospace',
          fontSize: settings.largeText ? '11px' : '10px',
        })
        .setVisible(false)
        .setOrigin(0.5),
    )
    const heading = this.add
      .text(160, 35, 'CHOOSE BACKGROUND', {
        color: settings.highContrast ? '#ffffff' : '#f8fafc',
        fontFamily: 'monospace',
        fontSize: settings.largeText ? '13px' : '12px',
      })
      .setOrigin(0.5)

    const renderSelection = (): void => {
      if (step === 'background') {
        backgroundOptions.forEach((text, index) => {
          text.setVisible(true)
          text.setColor(
            index === selectedIndex
              ? settings.highContrast
                ? '#ffff00'
                : '#f8fafc'
              : settings.highContrast
                ? '#ffffff'
                : '#cbd5e1',
          )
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
          text.setColor(
            index === selectedIndex
              ? settings.highContrast
                ? '#ffff00'
                : '#f8fafc'
              : settings.highContrast
                ? '#ffffff'
                : '#cbd5e1',
          )
          text.setText(
            index === selectedIndex
              ? `> ${STARTING_TRAITS[index]?.name}`
              : STARTING_TRAITS[index]?.name,
          )
        })
        heading.setText('CHOOSE STARTING TRAIT')
      }
      const selection =
        step === 'background'
          ? backgrounds[selectedIndex]?.name
          : STARTING_TRAITS[selectedIndex]?.name
      announceGameStatus(
        `${step === 'background' ? 'Choose background' : 'Choose starting trait'}. ${selection ?? ''}. Use arrow keys to choose.`,
      )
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
