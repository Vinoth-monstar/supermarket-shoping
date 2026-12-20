import assert from 'node:assert/strict'
import test from 'node:test'
import { stores } from '../lib/catalog.ts'
import { createStoreAudio, packageCue } from './audio.ts'
import { feedDuration, printDelay, renderCue, sampleRate } from './soundbank.ts'

test('rendered sounds have audible energy, silent edges and headroom', () => {
  for (const cue of ['roll', 'pick', 'tray', 'packet', 'bottle', 'lift', 'shelf', 'scan', 'paid', 'printer', 'on']) {
    const wave = renderCue(cue)
    assert.ok(wave.every(value => Math.abs(value) < .8), cue)
    assert.ok(wave.some(value => Math.abs(value) > .05), cue)
    assert.ok(wave[0] === 0 && wave.at(-1) === 0, cue)
    if (cue === 'printer') {
      const cutter = wave.slice(Math.round(sampleRate * feedDuration))
      assert.ok(cutter.some(value => Math.abs(value) > .2))
    }
  }
})

for (const store of Object.values(stores)) {
  test(store.name + ' uses tray, drink and packet impacts for the right product groups', () => {
    for (const product of store.products.filter(item => item.packSize)) assert.equal(packageCue(product), 'tray')
    assert.equal(packageCue(store.byId.maaza), 'bottle')
    assert.equal(packageCue(store.byId.milk), 'bottle')
    assert.equal(packageCue(store.byId.cheese), 'packet')
    assert.equal(packageCue(store.byId.lays), 'packet')
  })
}

// Capture what Web Audio is told to schedule without needing speakers in CI.
function setup(t) {
  const sources = []
  const contexts = []
  const param = () => ({ value: 0, setTargetAtTime(value) { this.value = value } })
  class Context {
    state = 'running'
    currentTime = 2
    constructor() { contexts.push(this) }
    createBuffer(_, length, rate) {
      return { duration: length / rate, copyToChannel(data) { this.samples = data } }
    }
    createBufferSource() {
      const source = {
        playbackRate: param(),
        connect(gain) { this.volume = gain.gain; return gain },
        disconnect() {},
        start(time) { this.startTime = time; sources.push(this) },
        stop(time = 0) { this.stopTime = time },
      }
      return source
    }
    createGain() { return { gain: param(), connect() {}, disconnect() {} } }
    async close() { this.state = 'closed' }
  }
  const settings = new Map()
  const env = {
    AudioContext: Context, window: new EventTarget(), document: new EventTarget(),
    localStorage: { getItem: key => settings.get(key), setItem: (k, v) => settings.set(k, v) },
  }
  for (const [key, value] of Object.entries(env)) {
    const previous = Object.getOwnPropertyDescriptor(globalThis, key)
    Object.defineProperty(globalThis, key, { configurable: true, value })
    t.after(() => previous ? Object.defineProperty(globalThis, key, previous) : delete globalThis[key])
  }
  const audio = createStoreAudio()
  const dispose = audio.mount(() => {})
  const interact = () => window.dispatchEvent(new Event('pointerdown'))
  return { audio, contexts, sources, interact, dispose }
}

test('rolling is gesture-gated, follows speed and stops without a second loop', t => {
  const { audio, sources, contexts, interact, dispose } = setup(t)
  audio.roll(1)
  assert.equal(contexts.length, 0)
  interact()
  audio.roll(0, 1)
  assert.equal(sources.length, 0)
  audio.roll(.24)
  const [wheel] = sources
  assert.equal(wheel.loop, true)
  const low = wheel.playbackRate.value, quiet = wheel.volume.value
  audio.roll(1.86)
  assert.ok(wheel.playbackRate.value > low && wheel.volume.value > quiet)
  assert.equal(sources.length, 1)
  audio.roll(0)
  assert.equal(wheel.volume.value, 0)
  assert.ok(wheel.stopTime > 2 && wheel.stopTime < 2.1)
  dispose()
  assert.equal(contexts[0].state, 'closed')
})

test('mute cancels even scheduled sounds and persists across a market switch', t => {
  const { audio, sources, interact, dispose } = setup(t)
  interact()
  audio.scan(8)
  assert.deepEqual(sources.map(s => s.startTime), [2, 2.18, 2.36])
  assert.equal(audio.toggle(), false)
  assert.ok(sources.every(s => s.stopTime === 0))
  interact()
  audio.pick()
  audio.success()
  assert.equal(sources.length, 3)
  dispose()
  const other = createStoreAudio()
  const cleanup = other.mount(enabled => assert.equal(enabled, false))
  interact()
  other.roll(1)
  assert.equal(sources.length, 3)
  assert.equal(other.toggle(), true)
  other.land(stores.in.byId.apples)
  assert.equal(sources.length, 5)
  cleanup()
})

test('success comes before the receipt feed and cannot double-print', t => {
  const { audio, sources, interact, dispose } = setup(t)
  interact()
  audio.success()
  audio.print()
  assert.deepEqual(sources.map(s => s.startTime), [2, 2 + printDelay])
  assert.equal(sources[1].buffer.samples.length, renderCue('printer').length)
  sources[1].onended()
  audio.print()
  assert.equal(sources.length, 3)
  assert.equal(sources[2].buffer, sources[1].buffer)
  dispose()
})

test('backgrounding a tab cancels sound and cleanup removes unlock listeners', t => {
  const { audio, sources, contexts, interact, dispose } = setup(t)
  interact()
  audio.roll(1)
  document.hidden = true
  document.dispatchEvent(new Event('visibilitychange'))
  assert.equal(sources[0].stopTime, 0)
  audio.lift()
  assert.equal(sources.length, 1)
  document.hidden = false
  interact()
  audio.shelf()
  assert.equal(sources.length, 2)
  dispose()
  interact()
  assert.equal(contexts.length, 1)
})
