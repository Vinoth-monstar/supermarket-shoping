// Original short mono samples, rendered once per cue. No network or codec
// dependency. The live scene controls wheel speed and cornering volume.
export const sampleRate = 24000
export const printDelay = .31
export const feedDuration = .78
export type Cue = 'roll' | 'pick' | 'tray' | 'bottle' | 'packet' | 'lift' | 'shelf' | 'scan' | 'paid' | 'printer' | 'on'

export function renderCue(cue: Cue) {
  const length = { roll: 3.2, pick: .24, tray: .38, bottle: .38, packet: .38,
    lift: .32, shelf: .2, scan: .14, paid: .86, printer: feedDuration + .19, on: .15 }[cue]
  const data = new Float32Array(Math.round(length * sampleRate))
  const tau = 2 * Math.PI
  let seed = 49637
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }

  function layer(at: number, duration: number, sound: (t: number) => number) {
    const start = Math.round(at * sampleRate)
    const end = Math.min(data.length, start + Math.round(duration * sampleRate))
    for (let i = start; i < end; i++) data[i] += sound((i - start) / sampleRate)
  }

  // Two low-pass time constants isolate the band of a physical texture.
  function noise(low: number, high: number) {
    const a = 1 - Math.exp(-tau * low / sampleRate)
    const b = 1 - Math.exp(-tau * high / sampleRate)
    let slow = 0, fast = 0
    return () => {
      const n = 2 * random() - 1
      slow += a * (n - slow)
      fast += b * (n - fast)
      return fast - slow
    }
  }
  function ring(at: number, hz: number, gain: number, decay: number) {
    layer(at, decay * 7, t => gain * Math.sin(tau * hz * t) * Math.exp(-t / decay) * Math.min(1, t * 1300))
  }
  function tap(at: number, gain: number, pitch: number) {
    const grit = noise(350, 6200)
    layer(at, .055, t => gain * grit() * Math.exp(-t * 127))
    ring(at, 183 * pitch, .46 * gain, .019)
    ring(at, 423 * pitch, .24 * gain, .011)
  }
  function wire(at: number, gain: number) {
    ring(at, 713, gain * .7, .043)
    ring(at, 1283, gain, .029)
    ring(at, 2141, gain * .42, .048)
    ring(at + .005, 3081, gain * .24, .017)
  }
  function crinkle(at: number, duration: number, gain: number) {
    const film = noise(1500, 9000)
    for (let i = 0; i < 32; i++) {
      const offset = random() * duration
      const level = gain * (.1 + random()) * Math.sin(Math.PI * offset / duration)
      layer(at + offset, .022, t => level * film() * Math.exp(-t * 240))
    }
  }

  if (cue === 'roll') {
    const rubber = noise(44, 285), axle = noise(220, 990), hiss = noise(1100, 5500)
    layer(0, length, t => {
      const wobble = 1 + .15 * Math.sin(tau * 4.69 * t) + .1 * Math.sin(tau * 5.31 * t)
      return wobble * (rubber() * .58 + axle() * .16 + hiss() * .022)
    })
    // The two axles cross each floor joint at slightly different times.
    for (let i = 0; i < 8; i++) {
      const joint = .044 + i * .4 + random() * .021
      for (const offset of [0, .145]) {
        const at = joint + offset
        const strength = .075 + random() * .072
        tap(at, strength, .67 + random() * .2)
        tap(at + .014, strength * .58, .95)
        wire(at + .01, strength * .16)
        wire(at + .029 + random() * .02, strength * .075)
      }
    }
  } else if (cue === 'pick' || cue === 'lift') {
    const removing = cue === 'lift'
    const air = noise(150, removing ? 1750 : 980)
    layer(0, length, t => .26 * air() * Math.sin(Math.PI * t / length) ** 2)
    crinkle(.004, .118, .21)
    if (removing) {
      wire(.004, .095)
      tap(.025, .23, 1.4)
      tap(.068, .14, 1.9)
    }
  } else if (cue === 'tray' || cue === 'bottle' || cue === 'packet') {
    const pitch = cue === 'bottle' ? .77 : cue === 'tray' ? 1 : 1.29
    tap(.003, .54, pitch)
    tap(.087, .175, pitch * 1.12)
    wire(.009, .11)
    wire(.092, .032)
    ring(.006, 98 * pitch, .22, .032)
    if (cue === 'bottle') {
      ring(.014, 484, .14, .055)
      ring(.032, 935, .07, .023)
    } else crinkle(.006, .166, cue === 'tray' ? .16 : .36)
  } else if (cue === 'shelf') {
    tap(.004, .36, .92)
    crinkle(.006, .094, .13)
  } else if (cue === 'scan') {
    layer(0, .094, t => {
      const phase = tau * 2034 * t
      const envelope = Math.min(1, t / .003, (.094 - t) / .009)
      return envelope * (.105 * Math.sin(phase) + .014 * Math.sin(phase * 3))
    })
  } else if (cue === 'paid' || cue === 'on') {
    for (const [at, hz] of cue === 'on' ? [[0, 880]] : [[0, 659.26], [.135, 987.77]]) {
      const decay = cue === 'on' ? .03 : .142
      ring(at, hz, .19, decay)
      ring(at, hz * 2.003, .052, decay * .52)
      ring(at + .009, hz * 1.5, .036, decay * .77)
    }
  } else if (cue === 'printer') {
    const paper = noise(520, 6800), gear = noise(100, 1280)
    tap(.002, .35, 1.46)
    let phase = 0
    layer(0, feedDuration, t => {
      const ramp = Math.min(1, t / .044, (feedDuration - t) / .035)
      const line = t % .121
      const feed = ramp * Math.min(1, .5 + 110 * Math.min(line, .121 - line))
      phase += tau * (83 + 4 * Math.sin(37 * t) + 24 * feed) / sampleRate
      const teeth = (.5 + .5 * Math.cos(phase)) ** 5
      const motor = .046 * Math.sin(phase * 4) + .022 * Math.sin(phase * 8) + .012 * Math.sin(phase * 15)
      return feed * (motor + paper() * (.073 + .09 * teeth) + gear() * .24 * teeth)
    })
    // Guillotine and spring return just after the last printed line.
    crinkle(feedDuration - .018, .074, .24)
    tap(feedDuration + .022, .48, 1.62)
    tap(feedDuration + .068, .35, .76)
    ring(feedDuration + .066, 837, .068, .023)
  }
  // Short shop reflections, with tapered edges for a click-free wheel loop.
  for (let i = data.length - 1; i >= 0; i--) {
    data[i] += .13 * (data[i - 337] || 0) + .07 * (data[i - 697] || 0)
    data[i] *= Math.min(1, i / 30, (data.length - 1 - i) / 150)
  }
  return data
}
