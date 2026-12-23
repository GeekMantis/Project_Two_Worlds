import Phaser from 'phaser'
import { announceAudioCue, announceGameStatus } from '../accessible-ui.ts'
import { getPlaceholderAudio } from '../audio.ts'
import { loadGameSettings } from '../settings.ts'
import { SceneKeys } from './scene-keys.ts'
import { createTitleMenuOptions, type TitleMenuOption } from './title-menu.ts'

export class TitleScene extends Phaser.Scene {
  private previousGamepadInput = { up: false, down: false, confirm: false }
  private moveSelectionHandler?: (direction: number) => void
  private confirmSelectionHandler?: () => void

  constructor() {
    super(SceneKeys.Title)
  }

  create(): void {
    this.previousGamepadInput = { up: false, down: false, confirm: false }
    const settings = loadGameSettings(localStorage)
    const audio = getPlaceholderAudio()
    const activateAudio = (): void =>
      audio.startMusic('real-world', settings.masterVolume)
    this.input.once('pointerdown', activateAudio)
    this.input.keyboard?.once('keydown', activateAudio)
    this.events.once('shutdown', () =>
      this.input.keyboard?.removeAllListeners(),
    )
    this.cameras.main.setBackgroundColor(
      settings.highContrast ? '#000000' : '#101827',
    )
    this.add
      .rectangle(160, 90, 260, 132, 0x0f172a, 0.94)
      .setStrokeStyle(2, settings.highContrast ? 0xffffff : 0x64748b)
    this.add.rectangle(160, 51, 260, 2, 0xfbbf24)
    this.add
      .text(160, 34, 'PROJECT TWO WORLDS', {
        color: settings.highContrast ? '#ffffff' : '#f8fafc',
        fontFamily: 'monospace',
        fontSize: settings.largeText ? '13px' : '11px',
      })
      .setOrigin(0.5)
    this.add
      .text(160, 59, 'TWO WORLDS. ONE CHOICE.', {
        color: settings.highContrast ? '#ffff00' : '#fbbf24',
        fontFamily: 'monospace',
        fontSize: settings.largeText ? '7px' : '6px',
      })
      .setOrigin(0.5)
    this.add
      .text(160, 143, 'ARROWS / WASD / D-PAD / CLICK  ·  ENTER / A SELECT', {
        color: settings.highContrast ? '#ffffff' : '#94a3b8',
        fontFamily: 'monospace',
        fontSize: settings.largeText ? '5px' : '4px',
      })
      .setOrigin(0.5)

    const options = createTitleMenuOptions(false)
    let selectedIndex = options.findIndex((option) => !option.disabled)
    const optionTexts = options.map((option, index) =>
      this.add
        .text(160, 88 + index * 20, option.label, {
          color: option.disabled
            ? '#94a3b8'
            : settings.highContrast
              ? '#ffffff'
              : '#cbd5e1',
          fontFamily: 'monospace',
          fontSize: settings.largeText ? '11px' : '9px',
        })
        .setOrigin(0.5)
        .setInteractive(),
    )
    const renderSelection = (): void => {
      optionTexts.forEach((text, index) => {
        text.setColor(
          options[index]?.disabled
            ? '#94a3b8'
            : index === selectedIndex
              ? settings.highContrast
                ? '#ffff00'
                : '#f8fafc'
              : settings.highContrast
                ? '#ffffff'
                : '#cbd5e1',
        )
        text.setText(
          index === selectedIndex
            ? `> ${options[index]?.label}`
            : options[index]?.label,
        )
      })
      const selection = options[selectedIndex]
      if (selection) {
        announceGameStatus(`${selection.label}. Use arrow keys to choose.`)
      }
    }

    const moveSelection = (direction: number): void => {
      for (let attempt = 0; attempt < options.length; attempt++) {
        selectedIndex =
          (selectedIndex + direction + options.length) % options.length
        if (!options[selectedIndex]?.disabled) break
      }
      audio.playEffect('ui-move', settings.masterVolume)
      renderSelection()
      announceAudioCue(
        settings.visualSoundCues,
        options[selectedIndex]?.label ?? '',
      )
    }
    this.moveSelectionHandler = moveSelection
    this.confirmSelectionHandler = () => {
      const option = options[selectedIndex] as TitleMenuOption | undefined
      if (option?.id === 'new-game') {
        audio.playEffect('ui-confirm', settings.masterVolume)
        this.registry.set('titleChoice', 'new-game')
        this.scene.start(SceneKeys.CharacterCreation)
      }
    }

    this.input.keyboard?.on('keydown-UP', () => moveSelection(-1))
    this.input.keyboard?.on('keydown-W', () => moveSelection(-1))
    this.input.keyboard?.on('keydown-DOWN', () => moveSelection(1))
    this.input.keyboard?.on('keydown-S', () => moveSelection(1))
    this.input.keyboard?.on('keydown-ENTER', this.confirmSelectionHandler)

    optionTexts.forEach((text, index) => {
      text.on('pointerover', () => {
        if (!options[index]?.disabled) {
          selectedIndex = index
          audio.playEffect('ui-move', settings.masterVolume)
          renderSelection()
        }
      })
      text.on('pointerup', () => {
        if (!options[index]?.disabled) {
          selectedIndex = index
          audio.playEffect('ui-confirm', settings.masterVolume)
          this.registry.set('titleChoice', options[index]?.id)
          if (options[index]?.id === 'new-game') {
            this.scene.start(SceneKeys.CharacterCreation)
          }
        }
      })
    })

    renderSelection()
  }

  update(): void {
    const pad = this.input.gamepad?.getPad(0)
    const current = {
      up: Boolean(pad?.up || (pad?.leftStick.y ?? 0) < -0.5),
      down: Boolean(pad?.down || (pad?.leftStick.y ?? 0) > 0.5),
      confirm: Boolean(pad?.A),
    }
    if (current.up && !this.previousGamepadInput.up)
      this.moveSelectionHandler?.(-1)
    if (current.down && !this.previousGamepadInput.down)
      this.moveSelectionHandler?.(1)
    if (current.confirm && !this.previousGamepadInput.confirm)
      this.confirmSelectionHandler?.()
    this.previousGamepadInput = current
  }
}
