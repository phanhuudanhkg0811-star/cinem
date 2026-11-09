// Audible and haptic cues for the gate scanner (UC15). Tones are synthesised with the
// Web Audio API so no audio asset has to ship with the app.

let audioContext = null

function getAudioContext() {
  const AudioCtor = window.AudioContext || window.webkitAudioContext
  if (!AudioCtor) return null
  if (!audioContext) audioContext = new AudioCtor()
  if (audioContext.state === 'suspended') audioContext.resume()
  return audioContext
}

function tone(ctx, frequency, startOffset, duration, type, volume) {
  const oscillator = ctx.createOscillator()
  const gain = ctx.createGain()
  const start = ctx.currentTime + startOffset
  oscillator.type = type
  oscillator.frequency.setValueAtTime(frequency, start)
  gain.gain.setValueAtTime(0.0001, start)
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.015)
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration)
  oscillator.connect(gain)
  gain.connect(ctx.destination)
  oscillator.start(start)
  oscillator.stop(start + duration + 0.02)
}

function vibrate(pattern) {
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    navigator.vibrate(pattern)
  }
}

/** Bright two-note "ting" for an admitted ticket. */
export function playAdmitFeedback() {
  const ctx = getAudioContext()
  if (ctx) {
    tone(ctx, 880, 0, 0.14, 'sine', 0.22)
    tone(ctx, 1318.5, 0.12, 0.28, 'sine', 0.2)
  }
  vibrate(80)
}

/** Low triple buzz for a rejected ticket. */
export function playDenyFeedback() {
  const ctx = getAudioContext()
  if (ctx) {
    tone(ctx, 196, 0, 0.16, 'square', 0.12)
    tone(ctx, 196, 0.22, 0.16, 'square', 0.12)
    tone(ctx, 147, 0.44, 0.3, 'square', 0.12)
  }
  vibrate([120, 60, 120, 60, 200])
}
