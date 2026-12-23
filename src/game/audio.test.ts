import { describe, expect, it, vi } from 'vitest'
import { PlaceholderAudio } from './audio'

function createFakeAudioContext() {
  const oscillator = {
    type: 'sine' as OscillatorType,
    frequency: { setValueAtTime: vi.fn() },
    connect: vi.fn(),
    start: vi.fn(),
    stop: vi.fn(),
  }
  const gain = {
    gain: {
      setValueAtTime: vi.fn(),
      setTargetAtTime: vi.fn(),
      exponentialRampToValueAtTime: vi.fn(),
    },
    connect: vi.fn(),
  }
  const context = {
    currentTime: 3,
    state: 'running',
    destination: {},
    createOscillator: vi.fn(() => oscillator),
    createGain: vi.fn(() => gain),
    resume: vi.fn(),
  }
  return { context, oscillator, gain }
}

describe('placeholder audio', () => {
  it('synthesizes every note in a combat effect through the master volume', () => {
    const { context, oscillator, gain } = createFakeAudioContext()
    const audio = new PlaceholderAudio(() => context as unknown as AudioContext)

    audio.playEffect('combat-attack', 0.5)

    expect(context.createOscillator).toHaveBeenCalledTimes(2)
    expect(oscillator.start).toHaveBeenCalledTimes(2)
    expect(oscillator.stop).toHaveBeenCalledTimes(2)
    expect(gain.gain.setTargetAtTime).toHaveBeenCalledWith(0.5, 3, 0.02)
  })

  it('does not create or schedule audio when WebAudio is unavailable', () => {
    const createContext = vi.fn(() => undefined)
    const audio = new PlaceholderAudio(createContext)

    audio.playEffect('ui-confirm', 1)
    audio.startMusic('real-world', 1)

    expect(createContext).toHaveBeenCalledTimes(2)
  })
})
