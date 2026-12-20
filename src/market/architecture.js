import { stores, offer } from '../lib/catalog'
import { cases, crates, greens, rails, fillCase } from './shelves.js'
import { parts } from './materials.js'

const halfTurn = Math.PI
const right = Math.PI / 2

export function buildStore(T, world, m, target, store = stores.in) {
  const { byId, formatPrice } = store
  const my = store.market === 'my'
  const malayBays = ['Susu', 'Tenusu', 'Minuman', 'Teh & kopi', 'Barang dapur', 'Rempah', 'Snek', 'Pantri']
  const { box, panel, rod, add, finish } = parts(T, world)
  const cream = m.paint(0xffeed5)
  const ceiling = m.paint(0x967454)
  const shadow = m.paint(0x3f2f1b)
  const grass = m.paint(0x42690d)
  const greenTrim = m.paint(0x31553d)
  const lamp = new T.MeshBasicMaterial({ color: 0xfff2b4 })
  const glass = new T.MeshBasicMaterial({ color: 0xd9edf9, transparent: true, opacity: .085, depthWrite: false })
  const coolLight = new T.MeshBasicMaterial({ color: 0xeaf6ff })
  let seed = 598
  function random() {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }

  function ticket(id, name, x, y, z, width, yaw = 0) {
    const item = byId[id]
    const label = name + '  ' + formatPrice(item.price)
    const face = m.sign(label, 564, 118, 63, '#fff6de', '#183928', 10)
    panel(face, x, y, z, width, width * .21, yaw)
  }

  // The open strip between the fruit island and the chilled wall is the walkable area.
  box(ceiling, 0, 3.96, 1, 10, .12, 23)
  for (let i = -24; i < 25; i++) {
    const x = i * .195
    box(m.oak, x, 3.8, 1, .114, .215, 22, undefined, new T.Color().setScalar(.63 + random() * .36))
    if (i % 6 === 1) {
      box(m.light, x + .097, 3.73, 1, .064, .035, 22)
    }
  }
  for (let z = -9; z < 12; z += 2.95) {
    box(m.oakTrim, 0, 3.66, z, 10, .09, .105)
    for (const x of [-3, -.7, 1.65, 3.6]) {
      rod(m.black, [x, 3.6, z], [x, 3.68, z], .091)
      rod(m.light, [x, 3.59, z], [x, 3.61, z], .075)
    }
  }
  box(cream, 4.38, 1.92, -1, .16, 4, 20)
  box(m.green, -4.21, 1.15, -1.5, .14, 2.3, 17)
  for (let i = 0; i < greens.length; i++) {
    const z = 6.2 - i * 1.66
    const id = greens[i]
    panel(m.foliage, -4.19, 3, z, 1.67, 1.8, right)
    panel(m.vegetables, -4.04, 1.39, z, 1.66, 2.1, right)
    target(id, -4.01, 1.43, z, 1.66, 2.16, right)
    box(m.green, -4, 1.82, z, .08, .32, 1.66)
    panel(m.productMaterials[byId[id].tile], -3.94, 1.82, z + .51, .29, .29, right)
    ticket(id, byId[id].name.split(' (')[0], -3.94, 1.82, z - .17, .99, right)
    box(m.oakTrim, -4.04, 2.93, z - .83, .21, 1.71, .067)
    box(m.oak, -3.99, 2.41, z, .24, .075, 1.66)
    box(m.oakTrim, -3.99, 3.28, z, .24, .055, 1.66)
    panel(m.icons[8], -3.82, 2.44 + random() * .25, z + .4, 1.08, .96, 1.11)
  }

  // A wood-clad bakery wall and a freestanding display at the end of the aisle.
  box(m.oak, 0, 2, -9.88, 10, 4, .2)
  panel(m.bakery, .12, 1.87, -9.64, 4.24, 3.49)
  for (const [x, upper, lower] of [
    [-3.04, 'pav', 'burger'], [3.28, 'milk-bread', 'sweet-bun'],
  ]) {
    for (const [id, y] of [[upper, 2.24], [lower, 1.35]]) {
      target(id, x, y, -9.49, 2.05, .89)
      ticket(id, byId[id].name, x, y - .3, -9.47, 1.04)
    }
    panel(m.loaves, x, 1.68, -9.6, 1.95, 2)
    box(m.oakTrim, x, 2.9, -9.64, 2.09, .33, .39)
    box(m.oak, x, .46, -9.26, 2.09, .92, 1)
    box(m.light, x, 2.715, -9.51, 1.99, .026, .17)
    for (const side of [-1, 1]) box(m.oak, x + side, 1.82, -9.53, .1, 3.65, .23)
    box(m.green, x, 3.15, -9.44, 1.05, .28, .19)
    panel(m.icons[8], x, 3.25, -9.32, 1.23, .98)
  }
  box(m.oak, .15, .48, -8.9, 4.15, .96, 1.03)
  box(m.oakTrim, .15, .97, -8.9, 4.26, .085, 1.12)
  box(m.black, .15, .055, -8.9, 4.18, .11, 1.06)
  for (let i = -16; i <= 16; i++) box(m.oakTrim, i * .124 + .15, .51, -8.378, .018, .81, .02)
  for (const [x, id, name] of [[-.94, 'white-bread', 'White bread'], [1.18, 'multigrain', 'Multigrain']]) {
    target(id, x, 1.85, -9.59, 2.12, 1.72)
    ticket(id, name, x, 1.86, -9.56, .81)
  }
  for (const [x, id, name] of [[-1.14, 'wheat-bread', 'Whole wheat'], [1.42, 'brown-bread', my ? 'Wholemeal' : 'Brown bread']]) {
    target(id, x, .8, -8.36, 1.55, 1.6)
    ticket(id, name, x, 1.1, -8.406, .66)
    box(m.oak, x, 1.058, -8.76, 1.21, .18, .67)
    for (let i = -2; i <= 2; i++) {
      const tile = byId[id].tile
      const height = .5 + random() * .07
      const width = height * m.packs[tile].width / m.packs[tile].height
      panel(m.productMaterials[tile], x + i * .22, 1.1 + height / 2, -8.67 + random() * .12, width, height, 0, -.06 * i)
    }
    box(m.oakTrim, x, 1.11, -8.442, 1.23, .17, .042)
  }
  box(m.oakTrim, .14, 1.04, -8.69, .82, .07, .23)
  panel(m.sign(my ? 'Roti segar' : 'Fresh bread', 864, 228, 95, '#173a28', '#fff5e0', 12), .14, 1.18, -8.65, .85, .225)
  target('wheat-bread', .14, .66, -8.34, 1.02, 1.32)
  box(m.green, .14, 1.16, -8.69, .84, .22, .053)

  // Keep the fridge frames at the entrance. The dry shelves beyond are open.
  for (let i = 0; i < cases.length; i++) {
    const z = 5.64 - 1.68 * i
    const [name, rows] = cases[i]
    const chilled = i < 3
    box(m.enamel, 2.76, 1.28, z, .92, 2.56, 1.68)
    box(greenTrim, 2.28, .166, z, .16, .31, 1.685)
    box(m.black, 2.31, .034, z, .16, .07, 1.686)
    box(m.oak, 2.29, 2.53, z, .19, .26, 1.69)
    panel(m.sign(my ? malayBays[i] : name, 630, 112, 76, '#173f2d', '#fff7df', 10), 2.184, 2.53, z, 1.04, .185, -right)
    const stock = m.display(fillCase(rows, m.packs, chilled, z, target, store))
    panel(stock, 2.216, 1.368, z, 1.68, 2.056, -right)
    for (const y of rails) {
      box(chilled ? m.steel : m.oakTrim, 2.215, y, z, .13, .024, 1.68)
      box(coolLight, 2.2, y - .023, z, .105, .012, 1.68)
    }
    for (const side of [-.835, .835]) {
      box(m.black, 2.13, 1.37, z + side, .135, 2.13, .046)
      box(coolLight, 2.172, 1.37, z + side * .94, .03, 2, .018)
    }
    if (chilled) {
      panel(glass, 2.12, 1.36, z, 1.65, 2.09, -right)
      rod(m.black, [2.035, .79, z + .735], [2.035, 1.65, z + .735], .019)
      for (const y of [.8, 1.64]) box(m.black, 2.09, y, z + .735, .12, .032, .032)
    }
    box(m.steel, 2.173, .294, z, .14, .024, 1.689)
    box(m.oakTrim, 2.39, 3.14, z, .46, .99, 1.69)
    if (i % 2 === 0) {
      box(m.green, 2.08, 2.72, z, .22, .17, 1.45)
      panel(m.icons[8], 1.965, 2.86, z, .75, .78, -right)
      panel(m.icons[8], 1.97, 2.91, z + .42, .58, .71, -right)
    }
  }
  for (const z of [-7.1, 6.77]) {
    box(m.oakTrim, 2.65, 1.31, z, 1.1, 2.62, .34)
    panel(m.icons[8], 2, 2.48, z, .86, .93, -right)
  }

  // Tiered crates and real meshes for the round fruit.
  const { apple, round } = m.fruitShapes
  const leaf = new T.SphereGeometry(1, 7, 5)
  const fruitTypes = [0, 0, 1, 2, 3, 1, 0, 1, 2, 2]
  const labels = my
    ? ['Fuji', 'Epal merah', 'Mangga', 'Oren', 'Pisang', 'Jambu batu', 'Buah naga', 'Limau bali', 'Anggur', 'Kiwi']
    : ['Shimla', 'Ambri', 'Mosambi', 'Oranges', 'Bananas', 'Guava', 'Anar', 'Papaya', 'Grapes', 'Kiwi']
  const colours = { guava: 0xa1d34b, pomegranate: my ? 0xec3969 : 0xa21b36, papaya: my ? 0xcada59 : 0xffb738, grapes: 0x4a315d, kiwi: 0x977044 }
  for (let i = 0; i < crates.length; i++) {
    const z = 5.12 - 1.3 * i
    const id = crates[i]
    const type = fruitTypes[i]
    const skin = colours[id] ? m.paint(colours[id], { vertexColors: true }) : [m.apple, m.mango, m.orange][type]
    target(id, -2.115, 1.301, z, 1.3, 1.965, right, .283 - right)
    target(id, -1.16, .53, z, 1.3, 1.06, right)
    box(m.enamel, -2.17, .41, z, 1.78, .82, 1.30)
    box(greenTrim, -1.277, .43, z, .02, .67, 1.255)
    box(m.black, -2.14, .043, z, 1.78, .086, 1.304)
    box(m.oak, -1.23, .825, z, .112, .20, 1.307)
    box(m.oakTrim, -1.249, .709, z, .108, .035, 1.30)
    ticket(id, labels[i], -1.17, .815, z - .07, .465, right)
    box(m.oak, -1.229, .904, z, .125, .04, 1.301)
    box(shadow, -2.1, 1.017, z, 1.78, .09, 1.305, [0, 0, -.283])
    for (const end of [-.635, .635]) box(m.oak, -2.10, 1.15, z + end, 1.83, .238, .045, [0, 0, -.283])
    box(m.oak, -3, 1.04, z, .12, .86, 1.31)
    if (type >= 3) {
      for (let row = 0; row < 5; row++) {
        for (let j = 0; j < 5; j++) {
          panel(m.icons[type], -1.43 - row * .319, .997 + .099 * row, z + .253 * (j - 2), .43, .4, 1.13 + random() * .82, random() * 1.15 - .575)
        }
      }
      continue
    }
    for (let row = 0; row < 8; row++) {
      for (let j = 0; j < 6; j++) {
        const x = -1.38 - row * .209 + random() * .051
        const height = .932 + row * .061 + random() * .07 + Math.sin(j * .595) * .052
        const depth = z + (j - 2.5) * .20 + (row % 2) * .036 + random() * .04 - .031
        const scale = .099 + random() * .022
        const tint = new T.Color().setScalar(.69 + .38 * random())
        if (type === 1) tint.g *= .36 + random() * .88
        if (type === 2) tint.g *= .71 + random() * .59
        if (id === 'grapes') {
          for (let k = 0; k < 8; k++) {
            add(round, skin, [x + (k % 2) * .084, height + ((k >> 1) % 2) * .076, depth + (k >> 2) * .084],
              [.057, .06, .057], undefined, tint)
          }
          continue
        }
        add(type === 0 ? apple : round, skin, [x, height, depth],
          [scale, scale * (type === 1 ? 1.23 : 1), scale], [random() * .51 - .255, random() * 6, random() * .72 - .36], tint)
        if (type === 0 || random() < .18) {
          rod(shadow, [x, height + .073, depth], [x + .022, height + .13, depth + .012], .005)
          if (random() < .32) add(leaf, grass, [x + .035, height + .114, depth], [.049, .006, .022], [random() * .75, random() * 3, .3])
        }
      }
    }
  }

  function hanging(label, x, y, z, width, yaw) {
    const height = width * .244
    for (const signSide of [0, halfTurn]) {
      panel(label, x, y, z, width, height, yaw + signSide)
    }
    for (const side of [-1, 1]) {
      const dx = side * width * .37 * Math.cos(yaw)
      const dz = -side * width * .37 * Math.sin(yaw)
      rod(m.black, [x + dx, y + height * .495, z + dz], [x + dx, 3.83, z + dz], .008)
    }
  }
  hanging(m.sign(my ? '01   Buah segar' : '01   Fresh produce', 1152, 280, 112, '#123e2d', '#fff8e3'), -1.53, 2.65, 1.29, 2.11, .12)
  hanging(m.sign(my ? '02   Tenusu' : '02   Dairy', 896, 216, 112, '#123e2d', '#fff8e3'), 1.38, 2.64, -.48, 1.53, -.24)
  for (const [id, z] of [['ambri', 3.22], ['grapes', -4.85]]) {
    const board = m.sign(offer(byId[id]).toUpperCase().replace(' ', '\n'), 460, 494, 174, '#f34a0c', '#fff6df', 40)
    target(id, -2.18, 1.79, z, .45, .48, .57)
    rod(m.oakTrim, [-2.18, 1.06, z], [-2.18, 1.558, z], .016)
    panel(board, -2.18, 1.79, z, .437, .467, .57)
    panel(board, -2.18, 1.79, z, .437, .467, .57 + halfTurn)
  }
  box(lamp, -.12, 3.53, -9.32, 4.23, .04, .045)
  finish()
}

export function createFloor(T, stone, reflection) {
  // Project a low-resolution mirror of the store onto the stone, with a broad
  // blur for a honed finish. Draw only while the camera is moving.
  const material = new T.ShaderMaterial({
    uniforms: { terrazzo: { value: stone }, reflected: { value: reflection } },
    vertexShader: `
      varying vec3 world;
      varying vec4 screen;
      void main() {
        world = (modelMatrix * vec4(position, 1.0)).xyz;
        screen = projectionMatrix * viewMatrix * vec4(world, 1.0);
        gl_Position = screen;
      }`,
    fragmentShader: `
      varying vec3 world;
      varying vec4 screen;
      uniform sampler2D terrazzo;
      uniform sampler2D reflected;
      void main() {
        vec2 xz = world.xz;
        vec3 base = texture2D(terrazzo, xz / 1.05).rgb;
        vec2 uv = .5 + screen.xy / screen.w * .5;
        vec3 sheen = texture2D(reflected, uv, 2.6).rgb;
        float edge = min(xz.x + 1.26, 2.2 - xz.x);
        float shade = .44 + .56 * smoothstep(-.08, .92, edge);
        float pane = fract((xz.y + .54 * xz.x) * .56);
        float sunlight = smoothstep(.05, .13, pane) * (1. - smoothstep(.88, .99, pane));
        sunlight *= smoothstep(-1.35, .22, xz.x) * smoothstep(-8., -4., xz.y);
        vec3 tint = vec3(.81,.775,.74) + sunlight * vec3(.86,.69,.46);
        vec3 col = mix(base * tint * shade, sheen, .255);
        gl_FragColor = vec4(col, 1.);
        #include <colorspace_fragment>
      }`,
  })
  const floor = new T.Mesh(new T.PlaneGeometry(9.4, 23), material)
  floor.rotation.x = -Math.PI / 2
  floor.position.z = 1
  return floor
}
