import type { Product } from '../lib/catalog.ts'
import { printDelay, renderCue, sampleRate, type Cue } from './soundbank.ts'

const preference = 'supermarket.sound'
type Voice = { source: AudioBufferSourceNode, level: GainNode }

export function packageCue(product: Product) {
  if (product.packSize) return 'tray'
  if (product.category === 'Cold drinks' || (product.category === 'Dairy' && /milk/i.test(product.name))) return 'bottle'
  return 'packet'
}

export function createStoreAudio() {
  let context: AudioContext | undefined
  let enabled = true
  let active = false
  let rolling: Voice | undefined
  let printing: Voice | undefined
  const buffers = new Map<Cue, AudioBuffer>()
  const voices = new Set<Voice>()

  // Called in the original user gesture, including touch release on mobile.
  function unlock() {
    if (!enabled || document.hidden) return
    try {
      context ??= new AudioContext({ latencyHint: 'interactive' })
      if (context.state !== 'running') void context.resume().catch(() => {})
      active = true
    } catch {
      // A blocked audio device must never interrupt a shopping action.
      active = false
    }
  }

  function play(cue: Cue, volume = 1, delay = 0, rate = 1) {
    if (!context || !active || !enabled) return
    let buffer = buffers.get(cue)
    if (!buffer) {
      const samples = renderCue(cue)
      buffer = context.createBuffer(1, samples.length, sampleRate)
      buffer.copyToChannel(samples, 0)
      buffers.set(cue, buffer)
    }
    const source = context.createBufferSource()
    const level = context.createGain()
    const voice = { source, level }
    source.buffer = buffer
    source.loop = cue === 'roll'
    source.playbackRate.value = rate
    level.gain.value = volume
    source.connect(level).connect(context.destination)
    source.onended = () => {
      if (printing === voice) printing = undefined
      voices.delete(voice)
      source.disconnect()
      level.disconnect()
    }
    voices.add(voice)
    source.start(context.currentTime + delay, source.loop ? Math.random() * buffer.duration : 0)
    return voice
  }

  function roll(speed: number, yawRate = 0) {
    if (!context || !active) return
    if (speed < .065) {
      if (rolling) {
        rolling.level.gain.setTargetAtTime(0, context.currentTime, .017)
        rolling.source.stop(context.currentTime + .085)
        rolling = undefined
      }
      return
    }
    const pace = Math.min(1.18, speed / 1.86)
    const turn = Math.min(1, Math.abs(yawRate) / 1.65)
    const rate = .47 + .55 * pace
    rolling ??= play('roll', 0, 0, rate)
    if (!rolling) return
    const now = context.currentTime
    rolling.source.playbackRate.setTargetAtTime(rate, now, .046)
    rolling.level.gain.setTargetAtTime(Math.sqrt(pace) * (.54 + .12 * turn), now, .035)
  }

  function silence() {
    active = false
    rolling = printing = undefined
    for (const voice of voices) voice.source.stop()
    voices.clear()
  }

  function mount(onChange: (value: boolean) => void) {
    try { enabled = localStorage.getItem(preference) !== 'off' } catch { /* private browsing */ }
    onChange(enabled)
    const events = new AbortController()
    const options = { capture: true, signal: events.signal }
    for (const event of ['pointerdown', 'pointerup', 'keydown', 'click']) {
      window.addEventListener(event, unlock, options)
    }
    window.addEventListener('blur', silence, { signal: events.signal })
    window.addEventListener('pagehide', silence, { signal: events.signal })
    document.addEventListener('visibilitychange', () => { if (document.hidden) silence() }, options)
    return () => {
      events.abort()
      silence()
      if (context) void context.close().catch(() => {})
      context = undefined
      buffers.clear()
    }
  }

  function toggle() {
    enabled = !enabled
    try { localStorage.setItem(preference, enabled ? 'on' : 'off') } catch { /* optional preference */ }
    if (enabled) {
      unlock()
      play('on', .5)
    } else silence()
    return enabled
  }

  // Slight pitch variation keeps repeated items from sounding identical.
  const handling = (cue: Cue) => play(cue, .85, 0, .95 + Math.random() * .1)
  function print(delay = 0) {
    if (!printing) printing = play('printer', .75, delay)
  }
  return {
    mount, toggle, roll, silence,
    pick() { handling('pick') },
    land(product: Product) { handling(packageCue(product)) },
    lift() { handling('lift') },
    shelf() { handling('shelf') },
    scan(count: number) {
      for (let i = 0; i < Math.min(3, count); i++) play('scan', .7, i * .18)
    },
    success() { play('paid'); print(printDelay) },
    print,
  }
}
export type StoreAudio = ReturnType<typeof createStoreAudio>
