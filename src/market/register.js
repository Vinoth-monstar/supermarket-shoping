import { parts } from './materials.js'
import { feedDuration, printDelay } from './soundbank.ts'

// Counter coordinates are local, with +Z pointing toward the shopper.
export const counter = { x: .41, z: 10.15 }
export const tillView = { x: counter.x, z: 7.68, yaw: Math.PI, pitch: -.044 }

function canvas2D(w, h) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  return canvas.getContext('2d')
}

function laneSign(m, logo) {
  const ctx = canvas2D(1472, 268)
  ctx.fillStyle = '#111c17'
  ctx.beginPath()
  ctx.roundRect(0, 0, 1472, 268, 26)
  ctx.fill()
  ctx.fillStyle = '#fffdf6'
  ctx.beginPath()
  ctx.roundRect(6, 6, logo ? 804 : 1170, 256, [22, 0, 0, 22])
  ctx.fill()
  if (logo) ctx.drawImage(logo, 70, 69, 677, 130)
  else {
    ctx.fillStyle = ctx.strokeStyle = '#0a432e'
    ctx.lineCap = ctx.lineJoin = 'round'
    ctx.lineWidth = 14
    ctx.stroke(new Path2D('M72 114 H210 M84 114 L100 181 H182 L198 114 M104 114 L128 75 M178 114 L154 75 M125 136 L127 158 M157 136 L155 158'))
    ctx.font = '800 116px Manrope, Arial, sans-serif'
    ctx.fillText('Kaunter Ekspres', 259, 171, 844)
  }
  ctx.textBaseline = 'middle'
  ctx.font = 'bold 94px "DM Sans", Arial, sans-serif'
  if (logo) ctx.fillText('Counter', 874, 141, 365)
  ctx.fillStyle = '#dcff86'
  ctx.font = 'bold 120px Manrope, Arial, sans-serif'
  ctx.fillText('01', logo ? 1270 : 1250, 138)
  const material = m.display(ctx.canvas)
  material.alphaTest = .5
  return material
}

function drawBill(ctx, { count, total, savings }, receipt, method, qr, { formatPrice, qrMethod }) {
  const width = ctx.canvas.width
  ctx.fillStyle = '#fffcf1'
  ctx.fillRect(0, 0, width, 640)
  ctx.fillStyle = '#0a432e'
  ctx.fillRect(0, 0, width, 130)
  ctx.textBaseline = 'middle'
  ctx.textAlign = 'left'
  ctx.fillStyle = ctx.strokeStyle = '#fff9e9'
  ctx.lineJoin = ctx.lineCap = 'round'
  ctx.lineWidth = 7
  ctx.stroke(new Path2D('M54 58 H128 M62 58 L71 91 H111 L120 58 M72 58 L84 39 M110 58 L98 39 M84 69 L85 80 M98 69 L97 80'))
  ctx.font = '800 56px Manrope, Arial, sans-serif'
  ctx.fillText('SuperMarket', 152, 68)
  ctx.textAlign = 'right'
  ctx.font = 'bold 45px "DM Sans", Arial, sans-serif'
  ctx.fillText(count + (count === 1 ? ' item' : ' items'), width - 60, 68)
  ctx.textAlign = 'center'
  if (receipt) {
    ctx.fillStyle = '#14724a'
    ctx.beginPath()
    ctx.arc(290, 234, 42, 0, Math.PI * 2)
    ctx.fill()
    ctx.lineWidth = 9
    ctx.strokeStyle = '#fffdf4'
    ctx.stroke(new Path2D('M269 233 L285 249 L311 219'))
    ctx.font = 'bold 57px "DM Sans", Arial, sans-serif'
    ctx.fillText('Payment successful', 633, 237)
  } else if (method === qrMethod) {
    // The sample artwork from MonBill's guide has no payment payload.
    ctx.drawImage(qr, 60, 177, 292, 292)
    ctx.fillStyle = '#506954'
    ctx.font = 'bold 46px "DM Sans", Arial, sans-serif'
    ctx.fillText(qrMethod === 'UPI' ? 'UPI  ·  DEMO QR' : 'DuitNow QR  ·  DEMO', 751, 232)
  } else {
    ctx.fillStyle = '#506954'
    ctx.font = 'bold 43px "DM Sans", Arial, sans-serif'
    ctx.fillText(method === 'Card' ? 'CARD  ·  DEMO TERMINAL' : 'TOTAL TO PAY', width / 2, 222)
  }
  ctx.fillStyle = '#0b3d2a'
  ctx.font = '800 185px Manrope, Arial, sans-serif'
  const showQR = !receipt && method === qrMethod
  ctx.fillText(formatPrice(total), showQR ? 751 : width / 2, 378, showQR ? 674 : width - 110)
  ctx.fillStyle = '#d5dfcf'
  ctx.fillRect(64, 500, width - 128, 3)
  ctx.fillStyle = '#196044'
  ctx.font = 'bold 48px "DM Sans", Arial, sans-serif'
  const summary = savings ? 'You save ' + formatPrice(savings) : count ? 'All items added' : 'Your trolley is empty'
  ctx.fillText(receipt ? receipt.method + '  ·  Demo payment' : summary, width / 2, 566)
}

export function makeRegister(T, world, m, logo, qr, store) {
  const { formatPrice } = store
  const station = new T.Group()
  station.position.set(counter.x, 0, counter.z)
  station.rotation.y = Math.PI
  world.add(station)
  const { box, panel, rod, add, finish } = parts(T, station)
  const brass = m.paint(0xd7a050, { metalness: .3, roughness: .38 })
  const graphite = m.paint(0x1a2220, { roughness: .45 })
  const glass = m.paint(0x1d282a, { metalness: .27, roughness: .18 })
  const marble = m.paint(0xfff5df, { map: m.stone, roughness: .42 })
  const kraft = m.paint(0xd69e5f, { roughness: .94 })
  const glow = new T.MeshBasicMaterial({ color: 0xffefb1 })
  const led = new T.MeshBasicMaterial({ color: 0x60f8a2 })
  const beam = new T.MeshBasicMaterial({ color: 0xee4035 })

  // Continue the aisle's timber canopy into a glazed, plant-lined checkout bay.
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      panel(m.foliage, side * 4.55, 1.99, -1.18 + i * 1.98, 2.02, 4, -side * Math.PI / 2)
      box(m.oakTrim, side * 4.49, 2, -.2 + i * 1.98, .17, 4, .092)
    }
    box(m.oak, side * 4.52, 1.04, .8, .18, .11, 6.2)
    box(m.oak, side * 4.52, 2.98, .8, .18, .11, 6.2)
  }
  for (let i = -3; i <= 3; i++) {
    panel(m.foliage, i * 1.62, 2, -1.78, 1.64, 4)
    box(m.green, i * 1.62 + .8, 2, -1.72, .072, 4, .12)
  }
  for (const y of [.84, 2.8]) box(m.oakTrim, 0, y, -1.69, 9.3, .083, .15)
  box(m.oakTrim, 0, 1.97, -1.59, 3.52, 4, .22)
  for (let i = -18; i <= 18; i++) box(m.oak, i * .094, 1.97, -1.44, .071, 4, .103)
  for (const side of [-1, 1]) {
    box(brass, side * 1.765, 1.92, -1.432, .047, 4, .091)
    box(m.green, side * 2.81, .55, -1.39, 2.1, 1.1, .72)
    for (let i = 0; i < 4; i++) panel(m.icons[8], side * (2.05 + i * .52), 1.39, -1.04, 1.05, 1.28, side * .2, .13 * (i - 2))
  }

  // Green enamel pendant shades, brass fittings and hanging lane marker.
  const shade = new T.LatheGeometry([[.035, .16], [.08, .14], [.127, .081], [.18, .015], [.205, 0], [.205, -.021]].map(([x, y]) => new T.Vector2(x, y)), 32)
  const enamel = m.paint(0x164630, { roughness: .27, side: T.DoubleSide })
  for (const side of [-1, 1]) {
    const x = 1.416 * side
    rod(graphite, [x, 2.48, -.62], [x, 3.82, -.62], .009)
    rod(brass, [x, 2.445, -.62], [x, 2.55, -.62], .043)
    add(shade, enamel, [x, 2.314, -.62], [1, 1, 1])
    rod(brass, [x, 2.282, -.62], [x, 2.297, -.62], .203)
    rod(glow, [x, 2.274, -.62], [x, 2.282, -.62], .18)
    rod(graphite, [side * .716, 2.52, -.46], [side * .716, 3.8, -.46], .009)
  }
  panel(laneSign(m, logo), 0, 2.508, -.45, 1.923, .35)

  // Oak counter, recessed ribbed front, inset scanner and receipt station.
  box(m.enamel, 0, .46, 0, 4.03, .9, 1.05)
  box(graphite, 0, .066, .03, 4.05, .13, 1.028)
  for (let i = -27; i <= 27; i++) box(m.oakTrim, i * .073, .51, .541, .052, .74, .051)
  box(brass, 0, .86, .555, 4.09, .032, .051)
  box(m.oak, 0, .904, 0, 4.16, .075, 1.17)
  box(marble, 0, .975, 0, 4.22, .088, 1.22)
  const patch = new T.PlaneGeometry()
  for (const [x, z, width, depth] of [
    [0, .122, 1.06, .683], [-.958, .012, .691, .622], [.918, .24, .412, .433],
    [1.389, .15, .776, .568], [1.638, -.269, .682, .574],
  ]) add(patch, m.contact, [x, 1.021, z], [width, depth, 1], [-Math.PI / 2, 0, 0])
  box(m.steel, -1.57, 1.024, .113, .59, .018, .75)
  box(glass, -1.57, 1.035, .113, .505, .012, .64)
  box(beam, -1.57, 1.043, .113, .433, .004, .009)
  box(graphite, -.957, 1.117, .036, .345, .198, .36)
  box(m.black, -.957, 1.218, .036, .35, .043, .372)
  box(glass, -.957, 1.241, .064, .284, .008, .059)
  const paper = canvas2D(320, 560)
  const paperFace = m.display(paper.canvas)
  const slip = new T.Mesh(new T.PlaneGeometry(.23, 1), paperFace)
  slip.rotation.x = -.19
  station.add(slip)
  function printReceipt(receipt) {
    paper.fillStyle = '#fff9e9'
    paper.fillRect(0, 0, 320, 560)
    paper.fillStyle = '#244031'
    paper.textAlign = 'center'
    if (logo) paper.drawImage(logo, 49, 31, 222, 43)
    else {
      paper.font = 'bold 32px Arial, sans-serif'
      paper.fillText('Terima kasih!', 160, 64)
    }
    paper.font = 'bold 24px Arial, sans-serif'
    paper.fillText('SuperMarket · 01', 160, 118)
    paper.font = '21px monospace'
    paper.fillText(receipt.id, 160, 149)
    paper.fillRect(18, 170, 284, 2)
    paper.font = '20px Arial, sans-serif'
    receipt.lines.slice(0, 4).forEach((line, index) => {
      const y = 206 + index * 32
      paper.textAlign = 'left'
      paper.fillText(line.quantity + ' × ' + line.name, 18, y, 179)
      paper.textAlign = 'right'
      paper.fillText(formatPrice(line.quantity * line.price), 302, y, 96)
    })
    paper.textAlign = 'center'
    if (receipt.lines.length > 4) paper.fillText('+ ' + (receipt.lines.length - 4) + ' more', 160, 334)
    paper.fillRect(18, 353, 284, 2)
    paper.fillStyle = '#153628'
    paper.font = 'bold 49px Arial, sans-serif'
    paper.fillText(formatPrice(receipt.total), 160, 414, 268)
    paper.font = 'bold 26px Arial, sans-serif'
    paper.fillText(receipt.method + ' · DEMO RECEIPT', 160, 472, 284)
    paperFace.map.needsUpdate = true
  }
  box(led, -.85, 1.147, .219, .038, .012, .008)
  // Tilted card terminal and tactile key grid.
  box(graphite, .922, 1.08, .25, .211, .131, .225)
  box(m.black, .922, 1.179, .286, .234, .33, .054, [-.66, 0, 0])
  const terminal = canvas2D(384, 248)
  const terminalFace = m.display(terminal.canvas)
  add(patch, terminalFace, [.922, 1.248, .28], [.194, .125, 1], [-.66, 0, 0])
  for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) {
    const face = r === 3 ? [beam, brass, led][c] : m.steel
    box(face, .922 + (c - 1) * .06, 1.18 - r * .028, .334 + r * .022, .047, .026, .012, [-.66, 0, 0])
  }

  // Folded grocery bags and produce by the bagging area.
  for (const [x, z, h] of [[1.65, -.25, .56], [1.407, .161, .465]]) {
    box(kraft, x, 1.02 + h / 2, z, .41, h, .28)
    box(m.oakTrim, x, 1.018 + h, z, .384, .006, .25)
    for (const offset of [-.096, .096]) {
      const curve = new T.CatmullRomCurve3([[-.103, 0], [-.088, .123], [0, .169], [.088, .123], [.103, 0]].map(([u, v]) => new T.Vector3(x + u, 1.02 + h + v, z + offset)))
      add(new T.TubeGeometry(curve, 20, .009, 6, false), kraft, [0, 0, 0], [1, 1, 1])
    }
    panel(m.sign('SuperMarket', 470, 114, 69, '#17432d', '#fffaea', 15), x, 1.02 + h * .55, z + .142, .302, .074)
  }
  panel(m.icons[4], 1.47, 1.55, .17, .322, .316, .09, -.22)
  panel(m.icons[7], 1.695, 1.693, -.234, .385, .538, 0, -.25)
  add(m.fruitShapes.apple, m.apple, [1.298, 1.514, .214], [.075, .073, .075])
  rod(m.black, [1.297, 1.56, .216], [1.286, 1.615, .215], .004)

  // Customer-facing POS. Its canvas texture is refreshed only on cart changes.
  box(graphite, 0, 1.04, .14, .536, .043, .31)
  box(m.black, 0, 1.195, .109, .127, .347, .131)
  box(brass, 0, 1.147, .108, .13, .018, .134)
  const bezel = new T.Shape()
  const w = .675, h = .399, radius = .041
  bezel.moveTo(-w + radius, -h)
  bezel.lineTo(w - radius, -h)
  bezel.quadraticCurveTo(w, -h, w, -h + radius)
  bezel.lineTo(w, h - radius)
  bezel.quadraticCurveTo(w, h, w - radius, h)
  bezel.lineTo(-w + radius, h)
  bezel.quadraticCurveTo(-w, h, -w, h - radius)
  bezel.lineTo(-w, -h + radius)
  bezel.quadraticCurveTo(-w, -h, -w + radius, -h)
  add(new T.ExtrudeGeometry(bezel, { depth: .079, bevelSegments: 3, bevelSize: .013, bevelThickness: .012 }), graphite, [0, 1.604, .274], [1, 1, 1])
  const ctx = canvas2D(1152, 640)
  const screen = m.display(ctx.canvas)
  panel(screen, 0, 1.612, .367, 1.27, .706)
  box(led, .599, 1.23, .368, .033, .006, .005)
  finish()
  let lastId
  let feed = 0
  let printing = false
  function update(bill, receipt, method) {
    drawBill(ctx, receipt ?? bill, receipt, method, qr, store)
    screen.map.needsUpdate = true
    const card = (receipt?.method ?? method) === 'Card'
    terminal.fillStyle = card ? '#dcff86' : '#142421'
    terminal.fillRect(0, 0, 384, 248)
    if (card) {
      terminal.fillStyle = '#142421'
      terminal.textAlign = 'center'
      terminal.font = 'bold 45px Arial, sans-serif'
      terminal.fillText(receipt ? 'DEMO PAID' : 'TAP CARD', 192, 84)
      terminal.font = 'bold 75px Arial, sans-serif'
      terminal.fillText(formatPrice(receipt?.total ?? bill.total), 192, 181, 345)
    }
    terminalFace.map.needsUpdate = true
    if (lastId === (receipt?.id ?? null)) return
    lastId = receipt?.id ?? null
    slip.visible = !!receipt
    if (receipt) printReceipt(receipt)
    printing = !!receipt
    // Leave room for the payment chime before the motor starts.
    feed = receipt ? -printDelay / feedDuration : 0
  }
  function tick(dt, instant) {
    if (printing) feed = instant ? 1 : Math.min(1, feed + dt / feedDuration)
    const length = .01 + .389 * Math.max(0, feed)
    slip.scale.y = length
    slip.position.set(-.957, 1.24 + Math.cos(.19) * length / 2, .064 - Math.sin(.19) * length / 2)
    return printing && feed < 1
  }
  return { update, tick }
}
