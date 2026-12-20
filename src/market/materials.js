// Each atlas is a WebP data URL so the native MonstarX project can sync it as text.
import { producePacks } from './produce.js'
import { packTexture } from './shelves.js'
import shelves from './textures/shelves.txt?raw'
import finishes from './textures/finishes.txt?raw'
import goods from './textures/goods.txt?raw'

export async function loadImage(source) {
  const image = new Image()
  image.src = source
  await image.decode()
  return image
}

export function loadAtlases(atlases) {
  return Promise.all([shelves, finishes, goods, ...atlases].map(loadImage))
}

// Both the aisle and the trolley use the same mesh attributes and shading.
function makeFruitShapes(T) {
  const fruitProfile = []
  for (let i = 0; i <= 14; i++) {
    const a = i / 14 * Math.PI
    const r = Math.sin(a)
    const y = -Math.cos(a)
    fruitProfile.push(new T.Vector2(r * (.99 + y * .12), y * (.96 - .24 * Math.exp(-r * 5))))
  }
  const apple = new T.LatheGeometry(fruitProfile, 16)
  const round = new T.SphereGeometry(1, 14, 10)
  // Vertex colors soften the contact between tightly packed fruit.
  for (const shape of [round, apple]) {
    const vertices = shape.getAttribute('position')
    const colors = []
    for (let i = 0; i < vertices.count; i++) {
      const brightness = .36 + .64 * Math.min(1, Math.max(0, vertices.getY(i) + .57))
      colors.push(brightness, brightness, brightness)
    }
    shape.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  }
  return { apple, round }
}

export function createMaterials(T, images, anisotropy, store) {
  const [shelves, finishes, goods] = images
  function texture(canvas) {
    const map = new T.CanvasTexture(canvas)
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = Math.min(8, anisotropy)
    return map
  }
  function crop(image, x, y, w, h) {
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(w * image.width)
    canvas.height = Math.round(h * image.height)
    const ctx = canvas.getContext('2d')
    ctx.drawImage(image, x * image.width, y * image.height, canvas.width, canvas.height, 0, 0, canvas.width, canvas.height)
    return texture(canvas)
  }
  const tile = (image, col, row) => crop(image, col * .5 + .003, row * .5 + .003, .494, .494)
  const stone = tile(finishes, 0, 0)
  const wood = tile(finishes, 1, 0)
  const apple = tile(finishes, 0, 1)
  for (const map of [wood, stone, apple]) map.wrapS = map.wrapT = T.MirroredRepeatWrapping
  const rows = [0, .302, .614, 1]
  const icons = Array.from({ length: 9 }, (_, index) => {
    const row = Math.floor(index / 3)
    const map = crop(goods, (index % 3) / 3 + .001, rows[row], 1/3 - .002, rows[row + 1] - rows[row])
    return new T.MeshBasicMaterial({ map, alphaTest: .55, side: T.DoubleSide })
  })
  const packs = store.products.map(({ tile }) => packTexture(images[3 + Math.floor(tile / 40)], tile, store))
  const productMaterials = packs.map(canvas => new T.MeshBasicMaterial({
    map: texture(canvas), alphaTest: .49, side: T.DoubleSide,
  }))
  const photo = (map, color = 0xffffff) => new T.MeshBasicMaterial({ map, color })
  const paint = (color, options) => new T.MeshStandardMaterial({ color, roughness: .7, ...options })

  function sign(text, width, height, size, background, color, radius = 28) {
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = background
    ctx.beginPath()
    ctx.roundRect(0, 0, width, height, radius)
    ctx.fill()
    ctx.font = 'bold ' + size + 'px Arial, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = color
    const lines = text.split('\n')
    lines.forEach((line, i) => {
      ctx.fillText(line, width / 2, height / 2 + size * (.04 + i - (lines.length - 1) / 2), width - size * .55)
    })
    return new T.MeshBasicMaterial({ map: texture(canvas), alphaTest: .45 })
  }
  // Soft contact patches ground the groceries and the counter hardware
  // without adding a shadow-map pass to the moving camera.
  const patch = document.createElement('canvas')
  patch.width = patch.height = 128
  const ctx = patch.getContext('2d')
  const fade = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  fade.addColorStop(0, '#1e190fd6')
  fade.addColorStop(.55, '#20180e8a')
  fade.addColorStop(1, '#21190400')
  ctx.fillStyle = fade
  ctx.fillRect(0, 0, 128, 128)
  const contact = new T.MeshBasicMaterial({ map: texture(patch), transparent: true, depthWrite: false })

  // The fruit keeps its grain under the ceiling lights, even at close range.
  const peel = apple.clone()
  peel.repeat.set(2, 1)
  peel.needsUpdate = true
  const materials = {
    stone, icons, paint, sign, contact, fruitShapes: makeFruitShapes(T),
    oak: paint(0xffe9cb, { map: wood }),
    oakTrim: paint(0xd09962, { map: wood }),
    foliage: photo(tile(finishes, 1, 1), 0xfffffa),
    packs, productMaterials,
    display: canvas => photo(texture(canvas)),
    bakery: photo(tile(shelves, 0, 1)),
    loaves: photo(crop(shelves, .005, .644, .49, .29)),
    apple: paint(0xefccc5, { map: apple, roughness: .31, vertexColors: true }),
    mango: paint(0xffb221, { roughness: .36, vertexColors: true, bumpMap: peel, bumpScale: .0013 }),
    orange: paint(0xff7708, { roughness: .4, vertexColors: true, bumpMap: peel, bumpScale: .0024 }),
    green: paint(0x174633),
    enamel: paint(0x133929, { roughness: .35 }),
    black: paint(0x292b26),
    steel: paint(0xbabbb5, { roughness: .35 }),
    white: paint(0xfff4df),
    light: new T.MeshBasicMaterial({ color: 0xfff9e6 }),
  }
  materials.produce = producePacks(T, materials, store)
  return materials
}

// Batch identical parts of the furniture, so the number of fruit and wire models
// doesn't set the number of draw calls. Matrices are local to the parent.
export function parts(T, parent) {
  const groups = new Map()
  const cube = new T.BoxGeometry()
  const flat = new T.PlaneGeometry()
  const cylinder = new T.CylinderGeometry(1, 1, 1, 16)
  const up = new T.Vector3(0, 1, 0)
  const pose = new T.Object3D()
  function addMatrix(geometry, material, matrix, color) {
    if (!groups.has(geometry)) groups.set(geometry, new Map())
    const materials = groups.get(geometry)
    if (!materials.has(material)) materials.set(material, [])
    materials.get(material).push({ matrix, color })
  }
  function add(geometry, material, position, scale, rotation = [0, 0, 0], color) {
    pose.position.fromArray(position)
    pose.scale.fromArray(scale)
    if (rotation.isQuaternion) pose.quaternion.copy(rotation)
    else pose.rotation.set(...rotation)
    pose.updateMatrix()
    addMatrix(geometry, material, pose.matrix.clone(), color)
  }
  function box(material, x, y, z, w, h, d, rotation, tint) {
    add(cube, material, [x, y, z], [w, h, d], rotation, tint)
  }
  function panel(material, x, y, z, width, height, yaw = 0, roll = 0, tint) {
    add(flat, material, [x, y, z], [width, height, 1], [0, yaw, roll], tint)
  }
  function rod(material, a, b, radius) {
    const start = new T.Vector3(...a)
    const end = new T.Vector3(...b)
    const center = start.clone().lerp(end, .5)
    const length = start.distanceTo(end)
    const rotation = new T.Quaternion().setFromUnitVectors(up, end.sub(start).normalize())
    add(cylinder, material, center.toArray(), [radius, length, radius], rotation)
  }
  function finish() {
    for (const [geometry, materials] of groups) {
      for (const [material, instances] of materials) {
        const mesh = new T.InstancedMesh(geometry, material, instances.length)
        instances.forEach(({ matrix, color }, index) => {
          mesh.setMatrixAt(index, matrix)
          if (color) mesh.setColorAt(index, color)
        })
        parent.add(mesh)
      }
    }
    groups.clear()
  }
  return { add, addMatrix, box, rod, panel, finish }
}
