import Phaser from 'phaser'
import type { GlitchEvent } from '../systems/glitch-triggers.ts'
import type { EchoPhase } from '../types/content.ts'

interface GlitchVisualStyle {
  tint: number
  flash: { red: number; green: number; blue: number }
  duration: number
  shakeIntensity: number
  scanlines: number
  textColor: string
}

const GLITCH_VISUAL_STYLES: Record<EchoPhase, GlitchVisualStyle> = {
  observer: {
    tint: 0x38bdf8,
    flash: { red: 110, green: 215, blue: 255 },
    duration: 1500,
    shakeIntensity: 0.004,
    scanlines: 4,
    textColor: '#bae6fd',
  },
  usurper: {
    tint: 0xf87171,
    flash: { red: 255, green: 110, blue: 110 },
    duration: 1900,
    shakeIntensity: 0.008,
    scanlines: 7,
    textColor: '#fecaca',
  },
  architect: {
    tint: 0xe879f9,
    flash: { red: 230, green: 120, blue: 255 },
    duration: 2300,
    shakeIntensity: 0.012,
    scanlines: 10,
    textColor: '#f5d0fe',
  },
}

export function showGlitchEffect(
  scene: Phaser.Scene,
  event: GlitchEvent,
  delay = 0,
): void {
  if (!Number.isSafeInteger(delay) || delay < 0) {
    throw new Error('Glitch effect delay must be a nonnegative safe integer')
  }

  const play = (): void => {
    const style = GLITCH_VISUAL_STYLES[event.phase]
    const { width, height } = scene.scale
    const seed = [...event.id].reduce(
      (total, character) => total + character.charCodeAt(0),
      0,
    )
    const overlay = scene.add.graphics().setScrollFactor(0).setDepth(1500)
    overlay.fillStyle(style.tint, 0.16)
    overlay.fillRect(0, 0, width, height)

    for (let index = 0; index < style.scanlines; index++) {
      const lineY = (seed + index * 31) % height
      const lineX = index % 2 === 0 ? 0 : Math.floor(width * 0.24)
      const lineWidth = index % 2 === 0 ? width : Math.ceil(width * 0.76)
      overlay.fillStyle(index % 2 === 0 ? style.tint : 0xffffff, 0.64)
      overlay.fillRect(lineX, lineY, lineWidth, 1 + (index % 2))
    }

    const label = scene.add
      .text(
        width / 2,
        height / 2,
        `ECHO SIGNAL: ${event.id.replaceAll('-', ' ').toUpperCase()}`,
        {
          color: style.textColor,
          fontFamily: 'monospace',
          fontSize: '8px',
          backgroundColor: '#0f172a',
          padding: { x: 4, y: 3 },
        },
      )
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(1501)

    scene.cameras.main.shake(style.duration, style.shakeIntensity)
    scene.cameras.main.flash(
      Math.min(style.duration, 100),
      style.flash.red,
      style.flash.green,
      style.flash.blue,
    )
    scene.tweens.add({
      targets: [overlay, label],
      alpha: { from: 1, to: 0 },
      duration: style.duration,
      ease: 'Cubic.Out',
      onComplete: () => {
        overlay.destroy()
        label.destroy()
      },
    })
  }

  if (delay === 0) {
    play()
  } else {
    scene.time.delayedCall(delay, play)
  }
}
