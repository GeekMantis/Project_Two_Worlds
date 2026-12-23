export function announceGameStatus(message: string): void {
  if (typeof document === 'undefined') return
  const announcer = document.getElementById('game-announcer')
  if (announcer) announcer.textContent = message
}

export function announceAudioCue(enabled: boolean, message: string): void {
  if (enabled) announceGameStatus(`${message} sound cue`)
}
