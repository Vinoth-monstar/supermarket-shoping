import { parts } from './materials.js'
import { doorstep, doorOpening } from './journey.js'
import { makeShopper } from './shopper.js'

const right = Math.PI / 2
const gold = '#ffbd37'
const pine = '#103e2c'
const ivory = '#fff8e5'

// Shopfront lettering is painted at sign resolution, independent of screen size.
function fascia(m, message, icon = true) {
  const canvas = document.createElement('canvas')
  canvas.width = 2048
  canvas.height = 360
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = pine
  ctx.fillRect(0, 0, 2048, 360)
  if (icon) {
    ctx.strokeStyle = gold
    ctx.lineWidth = 24
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.beginPath()
    ctx.moveTo(92, 156)
    ctx.lineTo(349, 156)
    ctx.moveTo(110, 156)
    ctx.lineTo(148, 274)
    ctx.lineTo(294, 274)
    ctx.lineTo(331, 156)
    for (const side of [-1, 1]) {
      ctx.moveTo(221 + side * 32, 73)
      ctx.lineTo(221 + side * 94, 155)
      ctx.moveTo(221 + side * 30, 165)
      ctx.lineTo(221 + side * 24, 265)
    }
    ctx.moveTo(136, 216)
    ctx.lineTo(306, 216)
    ctx.stroke()
  }
  ctx.fillStyle = ivory
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = '800 249px Manrope, Arial, sans-serif'
  ctx.letterSpacing = '-11px'
  ctx.fillText(message, icon ? 1187 : 1024, 191, icon ? 1540 : 1880)
  return m.display(canvas)
}

function glazing(T, m) {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 768
  const c = canvas.getContext('2d')
  const tint = c.createLinearGradient(0, 0, 290, 768)
  for (const [at, color] of [[0, '#94c4d444'], [.4, '#aad8df1a'], [.82, '#9bdbef10'], [1, '#6da6b044']]) tint.addColorStop(at, color)
  c.fillStyle = tint
  c.fillRect(0, 0, 512, 768)
  c.transform(1, 0, -.53, 1, 0, 0)
  c.fillStyle = '#fffcee1c'
  c.fillRect(302, 0, 84, 768)
  c.fillRect(403, 0, 20, 768)
  const material = m.display(canvas)
  material.transparent = true
  material.depthWrite = false
  material.side = T.DoubleSide
  return material
}

// Full-height trolley with a tapered wire basket, lower rack and swivel forks.
function cartModel(T, m, metal, tyres, brand) {
  const group = new T.Group()
  const { rod, add, box, panel, finish } = parts(T, group)
  const shadow = new T.PlaneGeometry()
  add(shadow, m.contact, [0, .009, 0], [1.12, 1.68, 1], [-right, 0, 0])
  const top = (s, t) => [s * (.327 - t * .056), 1.025 - t * .112, .397 - .87 * t]
  const base = (s, t) => [s * (.298 - t * .061), .55 + t * .052, .354 - .774 * t]
  const at = (s, t, f) => top(s, t).map((x, i) => x + f * (base(s, t)[i] - x))
  for (const side of [-1, 1]) {
    rod(metal, [side * .28, .15, .4], [side * .222, .15, -.413], .023)
    rod(metal, [side * .28, .157, .39], [side * .32, 1.06, .48], .022)
    rod(metal, [side * .278, .168, .328], [side * .236, .602, -.385], .018)
    for (let i = 0; i <= 6; i++) rod(metal, at(side, 0, i/6), at(side, 1, i/6), i === 0 ? .012 : .005)
    for (let i = 0; i <= 19; i++) rod(metal, top(side, i/19), base(side, i/19), .0045)
    rod(m.green, top(side, .87), top(side, 1), .017)
    for (let j = 0; j <= 1; j++) {
      const x = side * (j ? .22 : .28), z = j ? -.398 : .374
      rod(tyres, [x - .025, .065, z], [x + .025, .065, z], .065)
      rod(metal, [x - .027, .065, z], [x + .027, .065, z], .041)
      for (const k of [-1, 1]) rod(m.steel, [x + k * .032, .063, z], [x + k * .032, .149, z + .034], .012)
      rod(m.black, [x, .135, z + .034], [x, .159, z + .034], .045)
      add(shadow, m.contact, [x, .014, z], [.24, .27, 1], [-right, 0, 0])
    }
  }
  for (const end of [0, 1]) {
    for (let i = 0; i <= 6; i++) rod(metal, at(-1, end, i/6), at(1, end, i/6), i === 0 ? .011 : .005)
    for (let i = -6; i <= 6; i++) rod(metal, top(i/7, end), base(i/7, end), .0048)
    const z = end ? -.413 : .4
    rod(metal, [-.226, .15, z], [.226, .15, z], .018)
  }
  for (let i = -6; i <= 6; i++) {
    rod(metal, base(i/7, 0), base(i/7, 1), .005)
    rod(metal, [i*.036, .154, .405], [i*.034, .154, -.411], .005)
  }
  rod(m.green, [-.35, 1.055, .477], [.35, 1.055, .477], .035)
  for (const side of [-1, 1]) rod(m.enamel, [side*.29, 1.055, .477], [side*.35, 1.055, .477], .043)
  box(m.green, 0, .837, .404, .478, .142, .029)
  panel(brand, 0, .836, .421, .458, .09)
  finish()
  return group
}

export function buildForecourt(T, world, m, store) {
  const my = store.market === 'my'
  const { box, panel, rod, add, finish } = parts(T, world)
  const dark = m.paint(0x1b3129, { roughness: .35 })
  const brass = m.paint(0xe8ac49, { metalness: .22, roughness: .28 })
  const glow = new T.MeshBasicMaterial({ color: 0xffe4a1 })
  const leaf = new T.MeshBasicMaterial({ color: 0x123e2d })
  const glass = glazing(T, m)
  const steel = m.paint(0xb3bfbe, { roughness: .28, metalness: .19 })
  const rubber = m.paint(0x293334)
  const brand = fascia(m, 'SuperMarket')
  const plane = new T.PlaneGeometry()
  const doors = []
  const sill = doorstep
  const wallPoster = (x, title, label, icon, color) => {
    const z = sill + .19
    box(brass, x, 1.58, z, 1.51, 2.08, .078)
    box(leaf, x, 1.58, z + .044, 1.47, 2.04, .02)
    panel(m.sign(title, 816, 202, 111, pine, ivory, 0), x, 2.302, z + .065, 1.322, .328)
    panel(m.sign(label, 780, 142, 70, pine, gold, 0), x, 2.04, z + .066, 1.24, .226)
    const disk = new T.CircleGeometry(1, 56)
    add(disk, new T.MeshBasicMaterial({ color }), [x, 1.313, z+.07], [.578,.578,1])
    panel(m.icons[icon], x, 1.33, z + .092, 1.14, 1.2, 0, -.12)
  }

  // Deep slatted awning, brass edge and a backlit wordmark over the glass.
  box(m.oakTrim, 0, 4.32, 14.42, 16.1, .38, 3.15)
  box(dark, 0, 4.12, 14.46, 16.04, .08, 3.13)
  for (let i = -52; i <= 52; i++) box(m.oak, i * .15, 4.045, 14.42, .108, .114, 3.16)
  box(leaf, 0, 4.32, 16, 16.12, .43, .093)
  for (const z of [14.1, 15.81]) box(glow, 0, 3.972, z, 15.9, .025, .043)
  for (let x = -7; x <= 7; x += 2) {
    rod(dark, [x,3.957,15.1], [x,4.07,15.1], .105)
    rod(m.light, [x,3.945,15.1], [x,3.966,15.1], .082)
  }
  box(leaf, 0, 3.443, sill, 15.44, 1.2, .46)
  box(brass, 0, 2.87, sill + .235, 15.48, .04, .095)
  box(glow, 0, 2.832, sill + .18, 15.5, .018, .175)
  panel(brand, 0, 3.45, sill + .241, 4.85, .854)
  const direction = m.sign(my ? 'MASUK   ↑' : 'ENTRANCE   ↑', 784, 154, 97, pine, ivory, 20)
  const wayOut = m.sign(my ? 'KELUAR   ↑' : 'EXIT   ↑', 784, 154, 106, pine, ivory, 20)
  panel(direction, 0, 2.66, sill + .144, 1.46, .286)
  panel(wayOut, 0, 2.66, sill - .195, 1.46, .286, Math.PI)
  box(dark, 0, 2.785, sill, 3.76, .101, .23)
  for (const side of [-1, 1]) {
    const x = side * 5.72
    box(m.oakTrim, x, 1.415, sill, 3.93, 2.83, .21)
    for (let i = -12; i <= 12; i++) box(m.oak, x + i * .154, 1.423, sill + .134, .104, 2.84, .097)
    box(dark, side * 2.845, .108, sill, 1.97, .216, .18)
    panel(glass, side * 2.845, 1.472, sill, 1.98, 2.52)
    for (const post of [1.85, 3.81, 7.55]) box(dark, post * side, 1.43, sill, .112, 2.86, .246)
    for (const z of [7.64, 9.45, 11.26, 13.07]) {
      panel(m.foliage, side * 7.46, 1.97, z, 1.84, 3.93, -side * right)
      box(m.oakTrim, side * 7.34, 2, z - .91, .18, 4, .094)
    }
    box(m.oak, side * 7.31, .86, 10.3, .157, .148, 6.48)
    for (const x of [2.72, 4.07, 5.28]) {
      panel(m.icons[8], side * x, 3.815, sill + .32, .77, .82, 0, side * .16)
    }

    const door = new T.Group()
    doors.push(door)
    world.add(door)
    const frame = parts(T, door)
    frame.panel(glass, 0, 1.35, 0, 1.84, 2.694)
    for (const end of [-1,1]) frame.box(dark, .914 * end, 1.35, 0, .052, 2.7, .072)
    for (const y of [.058, 2.69]) frame.box(dark, 0, y, 0, 1.84, .12, .078)
    for (const y of [1.04, 1.16]) frame.box(m.light, 0, y, 0, 1.82, .021, .012)
    frame.box(leaf, 0, 1.099, 0, 1.82, .091, .012)
    frame.box(brass, -side * .803, 1.14, .044, .022, .55, .036)
    frame.finish()
  }
  wallPoster(-4.87, my ? 'Buah segar' : 'Fresh picks', my ? 'Dibungkus segar' : 'Packed fresh', 0, 0xf9b542)
  wallPoster(4.87, my ? 'Roti segar' : 'Bakery', my ? 'Dibakar hari ini' : 'Baked daily', 7, 0xf0c885)

  // Front-facing end caps hide the backs of the chilled wall and checkout.
  for (const side of [-1, 1]) {
    const x = side > 0 ? 3.78 : -3.74
    box(m.oakTrim, x, 1.463, 7.066, 1.206, 2.92, .114)
    for (let j = -5; j <= 5; j++) box(m.oak, x + j*.109, 1.465, 7.14, .077, 2.92, .059)
    panel(m.icons[8], x, 2.64, 7.24, 1.16, 1.36)
  }
  for (let i = 0; i < 3; i++) {
    const x = -6.33 + 1.24 * i
    panel(m.foliage, x, 1.9, 6.88, 1.26, 3.8)
    box(m.green, x + .622, 1.9, 6.905, .068, 3.8, .08)
  }
  // Recessed runner and metal thresholds.
  box(dark, 0, .008, 13.13, 3.72, .014, 2.48)
  for (let i = -24; i < 25; i++) box(m.green, i * .072, .017, 13.13, .043, .004, 2.426)
  for (const z of [11.89, 13.42, 13.57, 14.37]) box(steel, 0, .023, z, 3.75, .012, .041)
  function planter(x, z, width, yaw = 0) {
    const container = new T.Group()
    container.position.set(x, 0, z)
    container.rotation.y = yaw
    world.add(container)
    const b = parts(T, container)
    b.box(m.enamel, 0, .333, 0, width, .66, .74)
    b.box(brass, 0, .652, 0, width + .032, .042, .774)
    b.box(dark, 0, .673, 0, width - .06, .023, .699)
    for (let k = 0; k < Math.ceil(width / .37); k++) {
      const dx = -.5 * width + .2 + k * .362
      b.panel(m.icons[8], dx, .886 + .14 * Math.sin(k * 23), .09, .99, 1.18, .28, k * .41)
      b.panel(m.icons[8], dx, 1.1 + .13 * Math.cos(k), -.04, .72, 1.12, -.52, k * .23)
    }
    b.add(plane, m.contact, [0, .004, 0], [width * 1.66, 1.6, 1], [-right, 0, 0])
    b.finish()
  }
  planter(3.91, 14.38, 3.81)
  planter(-5.92, 14.2, 1.63)
  planter(-3.98, 9.38, 3.34, -.79)
  // A sheltered pedestrian courtyard beyond the checkout doors.
  for (let i = -4; i <= 4; i++) {
    panel(m.foliage, i * 2.62, 2.76, 25.47, 2.65, 6.2, Math.PI)
    box(m.oakTrim, i * 2.62 + 1.31, 2.23, 25.2, .12, 4.46, .22)
  }
  for (const side of [-1, 1]) {
    for (let j = 0; j <= 4; j++) {
      panel(m.foliage, side * 7.55, 2.75, 15.25 + j * 2.34, 2.39, 6.1, -side * right)
      box(m.oak, side * 7.22, 2.16, 14.07 + j * 2.34, .19, 4.32, .2)
    }
    planter(side * 5.2, 20.4, 5.2, right)
    planter(side * 3.76, 23.12, 3.6)
    for (const x of [3.34, 5.94]) box(m.oakTrim, side*x, 2.23, 22.16, .19, 4.46, .19)
    for (let k = 0; k < 5; k++) box(m.oak, side * 3.64, .52, 21.46 + k * .125, 2.48, .076, .111)
    for (const dx of [-.89,.89]) box(dark, side * 3.64 + dx, .25, 21.74, .088, .5, .56)
  }
  for (let i = 0; i < 26; i++) box(m.oak, 0, 4.48, 15.99 + i * .37, 15.35, .155, .157)
  box(m.oakTrim, 0, 4.288, 22.16, 15.34, .245, .205)
  box(leaf, 0, 2.29, 23.75, 4.94, 1.4, .25)
  for (const side of [-1, 1]) rod(brass, [side*1.83,2.965,23.75],[side*1.83,4.48,23.75], .026)
  panel(fascia(m, my ? 'Terima kasih!' : 'Thank you!', false), 0, 2.434, 23.609, 4.66, .82, Math.PI)
  panel(m.sign(my ? 'Jumpa lagi' : 'See you again soon', 960, 116, 82, pine, gold), 0, 1.936, 23.605, 2.78, .335, Math.PI)
  planter(0, 24.17, 5.2)
  // A trolley corral sits beside the entrance. Only the front cart is loose.
  const model = cartModel(T, m, steel, rubber, brand)
  const rack = new T.Group()
  world.add(rack)
  for (let i = 0; i < 5; i++) {
    const parked = model.clone()
    parked.position.set(-2.13 - i * .449, 0, 14.97)
    parked.rotation.y = 1.305
    rack.add(parked)
  }
  for (const x of [-4.89,-1.74]) rod(steel, [x,.016,15.568], [x,.747,15.568], .039)
  rod(steel, [-4.89,.747,15.568], [-1.74,.747,15.568], .039)
  panel(m.sign(my ? 'Troli' : 'Trolleys', 640, 146, 96, pine, ivory), -3.13, .753, 15.613, .95, .218)
  world.add(model)
  const passer = makeShopper(T, world, m, model.clone())
  finish()
  function update(z, pickup, leaving, progress) {
    const open = doorOpening(z, progress)
    doors.forEach((door, index) => door.position.set((index ? 1 : -1) * (.937 + open * 1.794), 0, sill + .079))
    model.visible = !leaving && pickup < 1
    model.position.set(-.12 - pickup * .26, 0, 16.28 + pickup * 1.1)
    model.rotation.y = -.62 * (1 - pickup)
    passer(progress)
  }
  return { update, rack, model }
}
