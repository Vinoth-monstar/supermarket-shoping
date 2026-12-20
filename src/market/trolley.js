import { stores } from '../lib/catalog'
import { parts } from './materials.js'
import { wheelRadius } from './drive.js'
import { flyToSlot } from './flight.js'
import { parkedHandle, handleReach } from './journey.js'

// In the parked view the whole frame is visible down to the floor. These
// are the same basket and handle used while steering, seen from further back.
const parkedScale = [1, 1.48, 1.86]
const tilt = -.22
function frameHeight(z, clearance) {
  const rise = (z + handleReach) * parkedScale[2] * Math.sin(tilt)
  return -.305 + (clearance - parkedHandle.y + rise) / (parkedScale[1] * Math.cos(tilt))
}

// Front casters sit below the basket. The steering fork and rolling tyre
// rotate on separate axes, so turning in place doesn't spin the wheels.
function makeCasters(T, m, group) {
  const tyre = new T.CylinderGeometry(wheelRadius, wheelRadius, .031, 18).rotateZ(Math.PI / 2)
  const hub = new T.CylinderGeometry(.031, .031, .034, 14).rotateZ(Math.PI / 2)
  const spindle = new T.BoxGeometry(.037, .007, .049)
  const fork = new T.BoxGeometry(.009, .075, .022)
  const rubber = m.paint(0x283430, { roughness: .9 })
  const casters = []
  for (const side of [-1, 1]) for (const front of [true, false]) {
    const mount = new T.Group()
    const z = front ? -1.098 : -.716
    mount.position.set(side * (front ? .256 : .302), frameHeight(z, .18), z)
    const wheel = new T.Group()
    wheel.position.set(0, -.07, .014)
    wheel.add(new T.Mesh(tyre, rubber), new T.Mesh(hub, m.steel), new T.Mesh(spindle, rubber))
    for (const sign of [-1, 1]) {
      const arm = new T.Mesh(fork, m.steel)
      arm.position.set(sign * .025, -.036, .007)
      arm.rotation.x = -.2
      mount.add(arm)
    }
    mount.add(wheel)
    group.add(mount)
    casters.push({ mount, wheel, front })
  }
  return ride => {
    for (const { mount, wheel, front } of casters) {
      if (front) mount.rotation.y = ride.caster
      wheel.rotation.x = ride.wheels
    }
  }
}

export function makeTrolley(T, m, store = stores.in) {
  const { byId } = store
  const group = new T.Group()
  const { rod, add, panel, finish } = parts(T, group)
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
  const chassis = (x, z) => [x, frameHeight(z, .18), z]
  const shadowAngle = -Math.PI / 2 - Math.atan(Math.tan(tilt) * parkedScale[2] / parkedScale[1])
  const patch = new T.PlaneGeometry()
  function contact(x, z, width, depth) {
    add(patch, m.contact, [x, frameHeight(z, .012), z], [width, depth, 1], [shadowAngle, 0, 0])
  }
  contact(0, -.905, 1.26, .89)
  for (const side of [-1, 1]) {
    const rear = chassis(side * .302, -.716)
    rod(chrome, rear, chassis(side * .256, -1.098), .015)
    rod(chrome, rear, [side * .343, -.478, -.70], .015)
    rod(chrome, rear, [side * .28, -.482, -1.105], .012)
    contact(side * .302, -.702, .25, .15)
    contact(side * .256, -1.084, .25, .15)
  }
  for (let i = -6; i <= 6; i++) {
    rod(chrome, chassis(i * .039, -1.098), chassis(i * .045, -.716), .004)
    rod(chrome, [i * .05, -.51, -.70], [i * .05, -.31, -.695], .0035)
  }
  rod(chrome, chassis(-.302, -.716), chassis(.302, -.716), .014)
  rod(chrome, chassis(-.256, -1.098), chassis(.256, -1.098), .014)
  for (const y of [-.355, -.41, -.465, -.51]) rod(chrome, [-.34, y, -.699], [.34, y, -.699], .004)
  // A central basket emblem fits between the two mobile controls.
  panel(m.sign('', 680, 192, 88, '#103e2c', '#fff8e5', 28), 0, -.414, -.69, .315, .086)
  const gold = new T.MeshBasicMaterial({ color: 0xffbd37 })
  const mark = (x, y) => [x, -.414 + y, -.685]
  for (const side of [-1, 1]) {
    rod(gold, mark(side * .04, .007), mark(side * .028, -.025), .0037)
    rod(gold, mark(side * .011, .008), mark(side * .009, -.025), .003)
    rod(gold, mark(side * .012, .03), mark(side * .029, .007), .0037)
  }
  rod(gold, mark(-.045, .007), mark(.045, .007), .0037)
  rod(gold, mark(-.03, -.025), mark(.03, -.025), .0037)
  finish()

  const guards = group.children.filter(mesh => mesh.material === handle || mesh.material === trim)
  const rollWheels = makeCasters(T, m, group)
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
  const reusable = [label]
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
    const item = byId[id].packSize ? m.produce.pick(id, .185) : new T.Group()
    if (!byId[id].packSize) {
      const img = m.packs[index]
      const scale = Math.min(size / img.width, .224 / img.height)
      const { geometry, material } = packet(index)
      const mesh = new T.Mesh(geometry, material)
      mesh.scale.set(img.width * scale, img.height * scale, img.width * scale)
      item.add(mesh)
    }
    item.userData.bottom = new T.Box3().setFromObject(item).min.y
    return item
  }

  const placed = new Map()
  // Keep the receipt separate from the editable cart. Only the paid
  // basket's own products are visible above the rim on the way out.
  const bags = new T.Group()
  bags.visible = false
  group.add(bags)
  let receiptId
  function pack(receipt) {
    if (receiptId === receipt?.id) return
    receiptId = receipt?.id
    if (!receipt) {
      bags.visible = false
      return
    }
    const goods = [...placed.values()].map(entry => entry.mesh.userData.unit.id)
    const count = receipt.count > 3 ? 2 : 1
    if (!bags.children.length) {
      const kraft = m.paint(0xd9a364, { roughness: .94 })
      const fold = m.paint(0xb77939)
      const logo = m.sign('SuperMarket', 520, 132, 73, '#17432d', '#fffaea', 16)
      for (let i = 0; i < 2; i++) {
        const carrier = new T.Group()
        const { box, panel, add, finish } = parts(T, carrier)
        for (const side of [-1, 1]) {
          box(kraft, 0, .097, side * .079, .228, .194, .005)
          box(fold, side * .112, .097, 0, .005, .194, .158)
          const path = new T.CatmullRomCurve3([[-.052,0],[-.044,.062],[0,.083],[.044,.062],[.052,0]]
            .map(([x,y]) => new T.Vector3(x, .19 + y, side * .073)))
          add(new T.TubeGeometry(path, 18, .004, 6, false), fold, [0,0,0], [1,1,1])
        }
        panel(logo, 0, .154, .082, .179, .044)
        finish()
        const groceries = new T.Group()
        carrier.add(groceries)
        carrier.userData.groceries = groceries
        bags.add(carrier)
      }
    }
    bags.children.forEach((carrier, i) => {
      carrier.visible = i < count
      const groceries = carrier.userData.groceries
      groceries.clear()
      if (!carrier.visible) return
      carrier.position.set(count === 1 ? 0 : i ? .129 : -.129, -.405, -.987)
      carrier.rotation.y = i ? -.09 : .06
      goods.slice(i * 2, i * 2 + 2).forEach((id, j) => {
        const item = makeItem(id)
        item.scale.setScalar(.58)
        item.rotation.z = j ? -.14 : .16
        item.position.set(goods.length === 1 ? 0 : j ? .048 : -.048, .2, j ? .021 : -.029)
        groceries.add(item)
      })
    })
  }
  function carryBags(progress) {
    bags.visible = !!receiptId && progress > 0
    bags.position.y = -.28 * (1 - Math.min(1, progress / .13)) ** 2
  }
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
  const parked = new T.Box3(new T.Vector3(-.38, -1.02, -1.16), new T.Vector3(.38, -.206, -.65))
  const localRay = new T.Ray()
  const inverse = new T.Matrix4()
  function covers(ray, atDoor = false) {
    return localRay.copy(ray).applyMatrix4(inverse.copy(group.matrixWorld).invert()).intersectsBox(atDoor ? parked : basket)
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
  function setGoods(units, instant, launches, added, onLand) {
    let waitingForImpact = false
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
      const end = new T.Vector3(x, y + (byId[id].packSize && i < 7 ? .02 : 0), z)
      if (previous && previous.position.equals(end)) return
      const mesh = previous?.mesh ?? makeItem(id)
      const dropping = !previous && key > mostRecent && !instant
      const impact = dropping && unit === added ? onLand : previous?.impact
      if (impact && unit === added) waitingForImpact = true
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
        flight, inFlight: dropping, impact,
        elapsed: flight ? -1 : instant || (!previous && !dropping) ? 1 : 0,
        initialSize: previous ? mesh.scale.x : size / .176,
        initialRoll: flight ? 0 : previous ? mesh.rotation.z : roll + (i % 2 ? -.6 : .6),
      })
    })
    mostRecent = Math.max(mostRecent, units.at(-1)?.key ?? -1)
    return waitingForImpact
  }

  function tick(dt, instant, portrait, ride) {
    if (ride) rollWheels(ride)
    let animating = false
    for (const entry of placed.values()) {
      const { mesh, start, position, dropping, roll, size, flight } = entry
      const duration = flight ? .84 : dropping ? .58 : .26
      // Start exactly at the pick, even on the first frame after being idle.
      const t = entry.elapsed = instant ? 1 : entry.elapsed < 0 ? 0 : Math.min(1, entry.elapsed + dt / duration)
      const u = dropping ? Math.min(1, t / .78) : t
      entry.inFlight = dropping && u < 1
      if (entry.impact && !entry.inFlight) {
        entry.impact()
        entry.impact = undefined
      }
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
      if (ride && !instant && !entry.inFlight) {
        // A little play in the load, with less travel for the lower row.
        const play = entry.slot < 7 ? .72 : 1
        mesh.rotation.x += ride.pitch * play
        mesh.rotation.z -= ride.roll * 2.6 * play
        mesh.position.x += ride.roll * .54 * play
        mesh.position.z += ride.pitch * .14 * play
      }
      mesh.scale.setScalar(entry.initialSize + (size - entry.initialSize) * ease)
      animating ||= t < 1
    }
    return animating
  }
  // Steer around the centre of the handle.
  const pivot = new T.Vector3()
  const offset = new T.Vector3()
  const resting = new T.Quaternion().setFromEuler(new T.Euler(tilt, -.55, 0, 'YXZ'))
  const orientation = new T.Quaternion()
  const anchor = new T.Vector3()
  function move(ride, baseHeight, scale, grip, camera) {
    group.scale.set(scale, scale, 1)
    group.rotation.set(ride.pitch * .1, ride.lean * Math.min(scale, 1), ride.roll + ride.sway * .42, 'YXZ')
    pivot.set(ride.sway * .45 * scale, -.305 * scale + baseHeight + ride.bob * .28, -handleReach)
    if (grip < 1) {
      // Start at the handle's fixed position on the pavement, then bring
      // the very same grip into the responsive first-person framing.
      orientation.copy(camera.quaternion).invert()
      anchor.copy(parkedHandle).sub(camera.position).applyQuaternion(orientation)
      // Centre the handle early so the closer end stays on narrow screens.
      anchor.x *= 1 - grip
      pivot.lerp(anchor, 1 - grip)
      group.quaternion.slerp(orientation.multiply(resting), 1 - grip)
      group.scale.lerp(offset.fromArray(parkedScale), 1 - grip)
    }
    offset.set(0, -.305, -handleReach).multiply(group.scale).applyQuaternion(group.quaternion)
    group.position.copy(pivot).sub(offset)
  }

  // Project the real handle ends onto the viewport for the touch target.
  const left = new T.Vector3(), right = new T.Vector3()
  function alignHandle(button, camera, width, height) {
    left.set(-.37, -.305, -.682).applyMatrix4(group.matrixWorld).project(camera)
    right.set(.37, -.305, -.682).applyMatrix4(group.matrixWorld).project(camera)
    const dx = (right.x - left.x) * width / 2
    const dy = (left.y - right.y) * height / 2
    const x = (2 + left.x + right.x) * width / 4
    const y = (2 - left.y - right.y) * height / 4
    button.style.width = Math.round(Math.hypot(dx, dy)) + 'px'
    button.style.height = Math.max(44, Math.round(dx * .078)) + 'px'
    button.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0) translate(-50%,-50%) rotate(' + Math.atan2(dy, dx).toFixed(4) + 'rad)'
  }

  return { group, setGoods, pack, carryBags, tick, move, alignHandle, hit, covers, release, reusable }
}
