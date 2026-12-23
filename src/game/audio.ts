import audioPresets from '../data/audio-presets.json'

type Waveform = OscillatorType
type MusicTheme = keyof typeof audioPresets.music
type AudioEffectId = keyof typeof audioPresets.effects

interface AudioContextFactory {
  (): AudioContext | undefined
}

const clampVolume = (volume: number): number =>
  Number.isFinite(volume) ? Math.min(1, Math.max(0, volume)) : 0

export class PlaceholderAudio {
  private context?: AudioContext
  private masterGain?: GainNode
  private musicTimer?: number
  private musicTheme?: MusicTheme
  private musicNoteIndex = 0
  private readonly createContext: AudioContextFactory

  constructor(createContext: AudioContextFactory) {
    this.createContext = createContext
  }

  setMasterVolume(volume: number): void {
    const context = this.getContext()
    if (!context || !this.masterGain) return
    this.masterGain.gain.setTargetAtTime(
      clampVolume(volume),
      context.currentTime,
      0.02,
    )
  }

  startMusic(theme: MusicTheme, volume: number): void {
    const context = this.getContext()
    if (!context) return
    this.setMasterVolume(volume)
    if (context.state === 'suspended') void context.resume()
    if (this.musicTheme === theme && this.musicTimer !== undefined) return

    this.stopMusic()
    this.musicTheme = theme
    this.musicNoteIndex = 0
    const track = audioPresets.music[theme]
    const playNextNote = (): void => {
      const frequency = track.notes[this.musicNoteIndex]
      if (frequency !== undefined) {
        this.playTone(
          track.waveform as Waveform,
          frequency,
          track.beatMs * 0.72,
          0.12,
        )
      }
      this.musicNoteIndex = (this.musicNoteIndex + 1) % track.notes.length
    }

    playNextNote()
    this.musicTimer = window.setInterval(playNextNote, track.beatMs)
  }

  stopMusic(): void {
    if (this.musicTimer !== undefined) window.clearInterval(this.musicTimer)
    this.musicTimer = undefined
    this.musicTheme = undefined
  }

  playEffect(effect: AudioEffectId, volume: number): void {
    const context = this.getContext()
    if (!context) return
    this.setMasterVolume(volume)
    if (context.state === 'suspended') void context.resume()

    const preset = audioPresets.effects[effect]
    let offset = 0
    for (const note of preset.notes) {
      this.playTone(
        preset.waveform as Waveform,
        note.frequency,
        note.durationMs,
        note.volume,
        offset,
      )
      offset += note.durationMs * 0.45
    }
  }

  private getContext(): AudioContext | undefined {
    if (!this.context) {
      this.context = this.createContext()
      if (!this.context) return undefined
      this.masterGain = this.context.createGain()
      this.masterGain.connect(this.context.destination)
    }
    return this.context
  }

  private playTone(
    waveform: Waveform,
    frequency: number,
    durationMs: number,
    volume: number,
    offsetMs = 0,
  ): void {
    const context = this.context
    const masterGain = this.masterGain
    if (!context || !masterGain) return

    const oscillator = context.createOscillator()
    const envelope = context.createGain()
    const startAt = context.currentTime + offsetMs / 1000
    const endAt = startAt + durationMs / 1000
    oscillator.type = waveform
    oscillator.frequency.setValueAtTime(frequency, startAt)
    envelope.gain.setValueAtTime(0.0001, startAt)
    envelope.gain.exponentialRampToValueAtTime(
      Math.max(0.0001, volume),
      startAt + 0.015,
    )
    envelope.gain.exponentialRampToValueAtTime(0.0001, endAt)
    oscillator.connect(envelope)
    envelope.connect(masterGain)
    oscillator.start(startAt)
    oscillator.stop(endAt)
  }
}

const placeholderAudio = new PlaceholderAudio(() => {
  if (
    typeof window === 'undefined' ||
    typeof window.AudioContext === 'undefined'
  )
    return undefined
  return new window.AudioContext()
})

export function getPlaceholderAudio(): PlaceholderAudio {
  return placeholderAudio
}
