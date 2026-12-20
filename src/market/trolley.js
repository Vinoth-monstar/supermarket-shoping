import { stores } from '../lib/catalog'
import { parts } from './materials.js'
import { flyToSlot } from './flight.js'

export function makeTrolley(T, m, store = stores.in) {
  const { byId } = store
  const my = store.market === 'my'
  const group = new T.Group()
  const { rod, add, finish } = parts(T, group)
  // A small procedural environment for the chrome wire. The bands reflect
  // the light ceiling, dark shelving, and pale floor, even in the near view.
  const chrome = new T.ShaderMaterial({
    vertexShader: `
      varying vec3 n;
      varying vec3 view;
      void main() {
        vec4 eye = modelViewMatrix * instanceMatrix * vec4(position, 1.);
        view = -eye.xyz;
        n = normalMatrix * mat3(instanceMatrix) * normal;
        gl_Position = projectionMatrix * eye;
      }`,
    fragmentShader: `
      varying vec3 n;
      varying vec3 view;
      void main() {
        vec3 r = reflect(-normalize(view), normalize(n));
        float shine = .35 + .22 * r.y + .19 * sin(r.y * 12. + r.x * 3.);
        shine += .65 * smoothstep(.72, .85, cos(13. * r.x + r.z * 5.));
        shine += .36 * smoothstep(.68, .94, r.y);
        gl_FragColor = vec4(vec3(.96, .99, 1.) * max(.035, shine), 1.);
        #include <colorspace_fragment>
      }`,
  })
  const handle = m.paint(0x075337, { roughness: .26 })
  const trim = m.paint(0x103a2d, { roughness: .32 })
  const endCap = new T.SphereGeometry(1, 20, 16)
  for (const side of [-1, 1]) {
    const back = [side * .314, -.232, -1.14]
    const front = [side * .347, -.305, -.682]
    rod(chrome, front, back, .009)
    rod(chrome, [side * .28, -.482, -1.105], [side * .33, -.53, -.69], .006)
    rod(chrome, back, [side * .28, -.482, -1.105], .009)
    for (let i = 1; i <= 12; i++) {
      const t = i / 13
      rod(chrome, [side * (.314 + t * .033), -.232 - t * .073, -1.14 + t * .458],
        [side * (.28 + .05 * t), -.482 - t * .048, -1.105 + .415 * t], .0034)
    }
    for (let i = 1; i <= 3; i++) {
      const t = i / 4
      rod(chrome, [side * (.314 - t * .034), -.232 - t * .25, -1.14 + t * .035],
        [side * (.347 - t * .017), -.305 - .225 * t, -.682 - .008 * t], .003)
    }
    add(endCap, trim, [side * .342, -.306, -.684], [.032, .034, .033])
    rod(trim, [side * .332, -.298, -.729], [side * .341, -.305, -.683], .023)
    rod(chrome, [side * .284, -.305, -.682], [side * .347, -.305, -.682], .018)
    rod(chrome, [side * .347, -.305, -.682], [side * .343, -.48, -.7], .017)
    rod(handle, [side * .238, -.232, -1.14], [side * .315, -.232, -1.14], .0125)
  }
  for (let i = -10; i <= 10; i++) {
    rod(chrome, [i * .03, -.232, -1.14], [i * .027, -.482, -1.103], .003)
    rod(chrome, [i * .027, -.482, -1.103], [i * .03, -.51, -.7], .0025)
  }
  for (let i = 0; i <= 4; i++) {
    const y = -.232 - i * .0625
    const z = -1.14 + i * .00875
    rod(chrome, [-.314 + i * .0085, y, z], [.314 - i * .0085, y, z], i === 0 ? .009 : .003)
  }
  rod(handle, [-.308, -.305, -.682], [.308, -.305, -.682], .024)
  // A shallow slotted insert inside the wire basket supports the bottom row.
  for (let i = -13; i <= 13; i++) {
    rod(trim, [i * .021, -.416, -1.101], [i * .021, -.416, -.712], .009)
  }
  for (const z of [-1.09, -.904, -.72]) rod(handle, [-.278, -.425, z], [.278, -.425, z], .009)
  finish()

  const guards = group.children.filter(mesh => mesh.material === handle || mesh.material === trim)
  const contents = new T.Group()
  group.add(contents)
  // Stagger the rows and stack smaller packs across the top. Reserve the
  // last position for the newest addition when the loose display is full.
  const slots = [
    [-.108, -.312, -1.025, .198, .12], [.102, -.312, -1.018, .192, -.10],
    [.006, -.304, -.908, .168, -.09], [-.204, -.296, -.925, .164, .18],
    [.211, -.297, -.916, .159, -.15], [-.102, -.295, -.804, .153, -.17],
    [.114, -.291, -.812, .155, .13], [-.233, -.238, -1.044, .127, .21],
    [.227, -.235, -1.045, .131, -.17], [.003, -.224, -1.067, .143, .06],
    [-.144, -.213, -.956, .139, -.15], [.142, -.218, -.962, .139, .23],
    [-.027, -.217, -.855, .136, -.14], [.211, -.216, -.849, .12, -.21],
    [-.204, -.209, -.844, .126, .21],
  ]
  const label = new T.PlaneGeometry()
  const twig = new T.CylinderGeometry(.004, .003, .04, 8)
  const stem = m.paint(0x512c11)
  const leaf = m.paint(0x3b801e)
  const skins = Object.fromEntries(Object.entries({
    guava: 0x9dba46, pomegranate: my ? 0xeb4472 : 0x9c2133, papaya: my ? 0xc6d655 : 0xffb13a, grapes: 0x523367, kiwi: 0x966336,
    onion: 0xc67289, tomato: 0xe43c21, potato: 0xcc9b57, capsicum: 0x63972a, cucumber: 0x377838,
    bhindi: 0x649029, carrot: 0xff731f, garlic: 0xeedac7, cauliflower: 0xfff5ca,
  }).map(([id, color]) => [id, m.paint(color, { vertexColors: true, roughness: .52 })]))
  const reusable = [label, twig, stem, leaf, ...Object.values(skins)]
  const shapes = new Map()
  const packed = m.sign('', 512, 144, 78, '#16442e', '#fff9ec')
  const tag = new T.Mesh(new T.PlaneGeometry(.168, .047), packed)
  tag.position.set(.012, -.257, -.679)
  tag.visible = false
  group.add(tag)
  const shadow = new T.MeshBasicMaterial({ color: 0x183b30, transparent: true, opacity: .42, depthWrite: false })
  const base = new T.Mesh(new T.PlaneGeometry(.555, .41), shadow)
  base.rotation.x = -Math.PI / 2
  base.position.set(0, -.423, -.9)
  group.add(base)

  // Bend the front of each package around its sides. Keep its label legible
  // while the package pitches and turns on the way into the basket.
  function packet(index) {
    if (shapes.has(index)) return shapes.get(index)
    const geometry = new T.PlaneGeometry(1, 1, 16, 8)
    const vertices = geometry.attributes.position
    const bottle = byId.maaza.tile <= index && index <= byId.bisleri.tile
    const shades = []
    for (let i = 0; i < vertices.count; i++) {
      const x = vertices.getX(i) * 2
      const y = vertices.getY(i) * 2
      const depth = bottle ? Math.sqrt(1 - x * x) : 1 - x ** 6
      vertices.setZ(i, (depth - .6) * (bottle ? .42 : .17) - y ** 6 * .032)
      const shade = .63 + .37 * depth
      shades.push(shade, shade, shade)
    }
    geometry.setAttribute('color', new T.Float32BufferAttribute(shades, 3))
    const material = m.productMaterials[index].clone()
    material.vertexColors = true
    reusable.push(geometry, material)
    shapes.set(index, { geometry, material })
    return { geometry, material }
  }

  function makeItem(id) {
    const size = .176
    const index = byId[id].tile
    const item = new T.Group()
    const { apple, round } = m.fruitShapes
    function piece(geometry, material, position, scale = [1, 1, 1]) {
      const mesh = new T.Mesh(geometry, material)
      mesh.position.fromArray(position)
      mesh.scale.fromArray(scale)
      item.add(mesh)
      return mesh
    }
    if (index <= 3) {
      const radius = Math.min(.176, size) * .42
      const material = [m.apple, m.apple, m.mango, m.orange][index]
      piece(index < 2 ? apple : round, material, [0, 0, 0], [radius, radius * (index === 2 ? 1.19 : 1), radius])
      if (index < 2) {
        piece(twig, stem, [0, radius, 0]).rotation.z = -.23
        piece(round, leaf, [-.02, radius + .004, 0], [.028, .006, .014]).rotation.z = -.32
      }
    } else if (id === 'bananas' || id === 'palak') {
      piece(label, m.icons[id === 'palak' ? 4 : 3], [0, 0, 0], [size, size, 1])
    } else if (skins[id]) {
      const skin = skins[id]
      if (['cucumber', 'bhindi', 'carrot'].includes(id)) {
        for (let i = -1; i <= 1; i++) {
          piece(round, skin, [i * .046, 0, 0], [.025, .109, .023]).rotation.z = -.23 * i
        }
      } else if (id === 'grapes' || id === 'cauliflower') {
        for (let i = 0; i < 17; i++) {
          const angle = i * 2.4
          const r = .052 * Math.sin(Math.PI * (i + 1) / 18)
          piece(round, skin, [r * Math.cos(angle), (i - 8) * .008, r * Math.sin(angle)], [.028, .027, .028])
        }
      } else {
        const height = id === 'papaya' && !my ? .102 : id === 'tomato' ? .062 : .078
        piece(round, skin, [0, 0, 0], [.07, height, .064]).rotation.z = .24
        if (['guava', 'tomato', 'capsicum'].includes(id)) {
          piece(round, leaf, [-.01, height, 0], [.03, .01, .015]).rotation.z = -.2
        }
      }
    } else {
      const img = m.packs[index]
      const scale = Math.min(size / img.width, .224 / img.height)
      const { geometry, material } = packet(index)
      piece(geometry, material, [0, 0, 0], [img.width * scale, img.height * scale, img.width * scale])
    }
    item.userData.bottom = new T.Box3().setFromObject(item).min.y
    return item
  }

  const placed = new Map()
  const releasedSlots = new WeakMap()
  // Detach only the tapped unit. The scene continues animating its real mesh,
  // while the vacated slot and the rest of the trolley update immediately.
  function release(unit) {
    const entry = placed.get(unit.key)
    if (!entry) return null
    entry.mesh.updateWorldMatrix(true, false)
    releasedSlots.set(unit, entry.slot)
    contents.remove(entry.mesh, entry.contact)
    placed.delete(unit.key)
    return entry.mesh
  }

  // An empty gap between groceries shouldn't activate a shelf behind the wire.
  const basket = new T.Box3(new T.Vector3(-.345, -.53, -1.14), new T.Vector3(.345, -.232, -.68))
  const localRay = new T.Ray()
  const inverse = new T.Matrix4()
  function covers(ray) {
    return localRay.copy(ray).applyMatrix4(inverse.copy(group.matrixWorld).invert()).intersectsBox(basket)
  }

  // Raycasting sees the entire packet rectangle. Match the material's alpha
  // test so a transparent corner doesn't steal taps from groceries behind it.
  const masks = new WeakMap()
  function hit(raycaster) {
    if (!placed.size) return null
    for (const { object, uv, distance } of raycaster.intersectObject(contents)) {
      const unit = object.parent.userData.unit
      // A second tap at the launch point should pick another pack, even
      // while the first one is still crossing the shelf.
      if (!unit || placed.get(unit.key)?.inFlight) continue
      const { map, alphaTest } = object.material
      if (alphaTest > 0 && map) {
        const image = map.image
        const { width, height } = image
        if (!masks.has(image)) masks.set(image, image.getContext('2d').getImageData(0, 0, width, height).data)
        const x = Math.min(width - 1, Math.floor(uv.x * width))
        const y = Math.min(height - 1, Math.floor((1 - uv.y) * height))
        if (masks.get(image)[(y * width + x) * 4 + 3] < alphaTest * 255) continue
      }
      if (raycaster.intersectObjects(guards)[0]?.distance < distance ||
          (tag.visible && raycaster.intersectObject(tag)[0]?.distance < distance)) return null
      return unit
    }
    return null
  }

  let overflow = 0
  let mostRecent = -1
  function setGoods(units, instant, launches) {
    const extra = Math.max(0, units.length - slots.length)
    if (extra !== overflow) {
      overflow = extra
      tag.visible = extra > 0
      const ctx = packed.map.image.getContext('2d')
      ctx.fillStyle = '#12452d'
      ctx.fillRect(0, 0, 512, 144)
      ctx.fillStyle = '#fff9ec'
      ctx.fillText('+' + extra + ' packed', 256, 74, 463)
      packed.map.needsUpdate = true
    }
    const visible = extra ? [...units.slice(0, slots.length - 1), units.at(-1)] : units
    const keep = new Set(visible.map(unit => unit.key))
    for (const [key, entry] of placed) {
      if (!keep.has(key)) {
        contents.remove(entry.mesh, entry.contact)
        placed.delete(key)
      }
    }
    // Leave neighbours where they are when a unit is lifted out. Only move
    // a top-row item down when there's an opening in a full bottom row.
    const occupied = new Set([...placed.values()].map(entry => entry.slot))
    const free = slots.map((_, i) => i).filter(i => !occupied.has(i))
    visible.forEach(unit => {
      const { key, id } = unit
      const previous = placed.get(key)
      let i = previous?.slot
      if (i === undefined) {
        const original = free.indexOf(releasedSlots.get(unit))
        i = original < 0 ? free.shift() : free.splice(original, 1)[0]
        releasedSlots.delete(unit)
      } else if (i >= 7 && free[0] < 7) {
        free.push(i)
        i = free.shift()
      }
      const [x, y, z, size, roll] = slots[i]
      const end = new T.Vector3(x, y, z)
      if (previous && previous.position.equals(end)) return
      const mesh = previous?.mesh ?? makeItem(id)
      const dropping = !previous && key > mostRecent && !instant
      const flight = dropping && launches?.get(key)
      const contact = previous?.contact ?? new T.Mesh(label, m.contact)
      if (!previous) {
        mesh.userData.unit = unit
        contact.rotation.x = -Math.PI / 2
        contact.scale.set(.18, .116, 1)
        contents.add(mesh, contact)
      }
      contact.position.set(x, -.404, z)
      contact.visible = i < 7
      const start = flight ? flight.start : previous ? mesh.position.clone() : end.clone()
      if (dropping && !flight) start.add(new T.Vector3(i % 2 ? .24 : -.24, .49, -.32))
      placed.set(key, {
        mesh, contact, slot: i, position: end, start, roll, size: size / .176, dropping,
        flight, inFlight: dropping,
        elapsed: flight ? -1 : instant || (!previous && !dropping) ? 1 : 0,
        initialSize: previous ? mesh.scale.x : size / .176,
        initialRoll: flight ? 0 : previous ? mesh.rotation.z : roll + (i % 2 ? -.6 : .6),
      })
    })
    mostRecent = Math.max(mostRecent, units.at(-1)?.key ?? -1)
  }

  function tick(dt, instant, portrait) {
    let animating = false
    for (const entry of placed.values()) {
      const { mesh, start, position, dropping, roll, size, flight } = entry
      const duration = flight ? .84 : dropping ? .58 : .26
      // Start exactly at the pick, even on the first frame after being idle.
      const t = entry.elapsed = instant ? 1 : entry.elapsed < 0 ? 0 : Math.min(1, entry.elapsed + dt / duration)
      const u = dropping ? Math.min(1, t / .78) : t
      entry.inFlight = dropping && u < 1
      let ease
      if (flight) {
        ease = flyToSlot(mesh.position, flight, position, u)
      } else {
        ease = u * u * (3 - 2 * u)
        mesh.position.lerpVectors(start, position, ease)
        if (dropping) mesh.position.y = start.y + (position.y - start.y) * u * u
      }
      if (dropping) {
        const rebound = Math.max(0, (t - .78) / .22)
        mesh.position.y += .092 * rebound * (1 - rebound)
      }
      if (portrait && entry.contact.visible) {
        const onTray = -.404 - mesh.userData.bottom * size
        mesh.position.y += (Math.max(-.364, onTray) - position.y) * ease
      }
      mesh.rotation.z = entry.initialRoll + (roll - entry.initialRoll) * ease
      const turn = flight ? Math.sign(start.x - position.x) * Math.sin(Math.PI * u) : 0
      mesh.rotation.z += turn * .25
      mesh.rotation.y = flight ? turn * .42 : dropping ? (1 - ease) * .74 : 0
      mesh.rotation.x = dropping ? Math.sin(Math.PI * u) * .4 : 0
      mesh.scale.setScalar(entry.initialSize + (size - entry.initialSize) * ease)
      animating ||= t < 1
    }
    return animating
  }
  return { group, setGoods, tick, hit, covers, release, reusable }
}
