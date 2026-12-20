import { createMaterials, loadAtlases, loadImage } from './materials.js'
import monbillLogo from '../brand/monbill.svg'
import demoQR from '../brand/sample-qr.svg'
import { buildStore, createFloor } from './architecture.js'
import { createTargets, viewpoint } from './targets.js'
import { makeRegister, tillView } from './register.js'
import { productLabel } from '../lib/catalog'
import { aisle, createDrive, createRide } from './drive.js'
import { bindHandle } from './handle.js'
import { makeTrolley } from './trolley.js'
import { flyToShelf, returnFlight, shelfFlight } from './flight.js'

const entrance = { x: -.28, z: 5.25, yaw: .13, pitch: -.046 }
const clamp = (n, min, max) => Math.min(max, Math.max(min, n))

export async function startMarket(canvas, handle, tooltip, onShelfTap, onActivity, onFailure, onRemove, store, atlases, audio) {
  const { byId, formatPrice } = store
  // MonstarX owns package.json. Use the pinned browser ESM distribution for
  // both local development and preview, without an external runtime request.
  const [T, images, logo, qr] = await Promise.all([
    import('./three-r180/three.module.min.js'), loadAtlases(atlases), store.market === 'in' ? loadImage(monbillLogo) : null, loadImage(demoQR),
  ])
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  renderer.autoClear = false
  const m = createMaterials(T, images, renderer.capabilities.getMaxAnisotropy(), store)
  const scene = new T.Scene()
  const world = new T.Group()
  scene.add(world)
  scene.background = new T.Color(0xfff1d8)
  scene.fog = new T.FogExp2(0xffedcc, .017)
  const camera = new T.PerspectiveCamera(61, 1, .045, 42)
  const cartCamera = new T.PerspectiveCamera(56, 1, .05, 5)
  const cartScene = new T.Scene()
  const trolley = makeTrolley(T, m, store)
  const launches = new Map()
  const origins = new WeakMap()
  const returns = new Map()
  cartScene.add(trolley.group)
  const light = new T.DirectionalLight(0xffedd2, 2.25)
  light.position.set(-3.5, 6, 3.5)
  const fill = new T.DirectionalLight(0xfff7e8, 1.14)
  fill.position.set(4, 5, -1.5)
  const ambient = new T.HemisphereLight(0xfff9ef, 0xffd9af, 1.22)
  scene.add(light, fill, ambient)
  cartScene.add(light.clone(), fill.clone(), ambient.clone())
  // Render all 20 pack thumbnails in one pass before sizing the live view.
  // This keeps the number of pieces on the card identical to the shelf.
  const thumbnails = new T.Scene()
  thumbnails.background = new T.Color(0xffffff)
  thumbnails.add(light.clone(), fill.clone(), ambient.clone())
  const overhead = new T.OrthographicCamera(-.5, 4.5, .5, -3.5, .1, 10)
  overhead.position.z = 3
  for (const product of store.products) {
    if (!product.packSize) continue
    const tray = m.produce.pick(product.id, .93)
    tray.position.set(product.tile % 5, -Math.floor(product.tile / 5), 0)
    tray.rotation.set(-.12, .075, -.052)
    thumbnails.add(tray)
  }
  renderer.setSize(800, 640, false)
  renderer.clear()
  renderer.render(thumbnails, overhead)
  const main = canvas.closest('main')
  if (main) {
    main.style.setProperty('--produce', 'url(' + canvas.toDataURL('image/webp', .92) + ')')
    main.dataset.trays = 'ready'
  }
  thumbnails.clear()

  const targets = createTargets(T)
  buildStore(T, world, m, targets.register, store)
  const register = makeRegister(T, world, m, logo, qr, store)
  const pointer = new T.Mesh(new T.RingGeometry(.039, .054, 36), new T.MeshBasicMaterial({
    color: 0xfff9eb, depthTest: false, transparent: true,
  }))
  pointer.renderOrder = 10
  pointer.visible = false
  scene.add(pointer)
  function highlight(surface) {
    pointer.visible = !!surface
    tooltip.hidden = true
    if (surface) {
      pointer.position.copy(surface.center)
      if (surface.center.z === -8.36) pointer.position.y = 1.27
      pointer.position.addScaledVector(surface.u, -.32 * surface.width)
    }
    invalidate()
  }
  function activity() {
    highlight(null)
    onActivity()
  }
  const reflection = new T.WebGLRenderTarget(480, 270, {
    generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter,
  })
  const floor = createFloor(T, m.stone, reflection.texture)
  scene.add(floor)

  const pose = { ...entrance }
  const keys = new Set()
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
  let paused = false
  let destination = null
  let walk = null
  let previousAisle = null
  let framing = 0
  let frame = 0
  let lastTime = 0
  let gesture = null
  const driver = createDrive()
  const { ride, step } = createRide()
  let baseHeight = 0
  let lastYaw = pose.yaw
  let dirty = true
  let disposed = false

  function invalidate() {
    if (!frame && !disposed) frame = requestAnimationFrame(draw)
  }

  function resize() {
    const width = Math.max(canvas.clientWidth, 1)
    const height = Math.max(canvas.clientHeight, 1)
    const aspect = width / height
    const scale = Math.min(window.devicePixelRatio, 1.8, Math.sqrt(2450000 / (width * height)))
    renderer.setSize(Math.round(width * scale), Math.round(height * scale), false)
    reflection.setSize(Math.round(width * .38), Math.round(height * .38))
    camera.aspect = cartCamera.aspect = aspect
    camera.fov = clamp(62 + (1.53 - aspect) * 20, 56, 84)
    if (aspect < .42) camera.fov = Math.max(camera.fov, 360 / Math.PI * Math.atan(.374 / aspect))
    camera.updateProjectionMatrix()
    cartCamera.updateProjectionMatrix()
    // Place the handle at the same viewport height in landscape and portrait.
    const size = clamp(aspect / 1.73, .43, 1.11)
    trolley.group.scale.set(size, size, 1)
    baseHeight = -.302 * (1 - size) - (aspect < .9 ? -.034 : .013)
    dirty = true
    invalidate()
  }

  const smooth = t => t * t * (3 - 2 * t)
  function faceNear(yaw) {
    return yaw + Math.round((pose.yaw - yaw) / (2 * Math.PI)) * 2 * Math.PI
  }

  function checkout(onArrival) {
    if (previousAisle) return
    stop()
    highlight(null)
    previousAisle = { ...(destination || pose) }
    destination = null
    const distance = Math.hypot(tillView.x - pose.x, tillView.z - pose.z)
    walk = {
      start: { ...pose }, end: { ...tillView, yaw: faceNear(tillView.yaw) },
      elapsed: 0, duration: 1.46 + distance * .117, onArrival,
    }
    canvas.style.cursor = 'default'
    invalidate()
  }

  function advanceWalk(dt) {
    // Finish the turn before rolling up to the display. A long trip spends
    // proportionally more time travelling along the straight aisle.
    const { start, end, duration, onArrival } = walk
    walk.elapsed += dt
    const t = reducedMotion.matches ? 1 : Math.min(1, walk.elapsed / duration)
    const turn = smooth(Math.min(1, walk.elapsed / .82))
    const travel = smooth(clamp((walk.elapsed - .32) / (duration - .32), 0, 1))
    pose.yaw = start.yaw + (end.yaw - start.yaw) * turn
    pose.pitch = start.pitch + (end.pitch - start.pitch) * turn
    pose.x = start.x + (end.x - start.x) * smooth(Math.min(1, travel * 2))
    pose.z = start.z + (end.z - start.z) * travel
    dirty = true
    if (t === 1) {
      Object.assign(pose, end)
      walk = null
      onArrival()
    }
  }

  function resumeShopping() {
    if (!previousAisle) return
    destination = { ...previousAisle, yaw: faceNear(previousAisle.yaw) }
    previousAisle = null
    walk = null
    canvas.style.cursor = 'grab'
    dirty = true
    invalidate()
  }

  function move(dt) {
    const oldX = pose.x
    const oldZ = pose.z
    const held = (...codes) => Number(codes.some(code => keys.has(code)))
    if (walk) {
      advanceWalk(dt)
    } else if (destination) {
      const coefficient = reducedMotion.matches ? 1 : 1 - Math.exp(-dt * 5.8)
      let residual = 0
      for (const field of Object.keys(pose)) {
        pose[field] += (destination[field] - pose[field]) * coefficient
        residual += Math.abs(destination[field] - pose[field])
      }
      if (residual < .003) {
        Object.assign(pose, destination)
        destination = null
      }
    } else if (!previousAisle && (grip.active() || keys.size || driver.moving)) {
      const pushing = grip.active()
      const drive = Number(pushing || held('KeyW', 'ArrowUp')) - held('KeyS', 'ArrowDown')
      const strafe = held('KeyD') - held('KeyA')
      const steer = grip.steer + held('ArrowLeft') - held('ArrowRight') - (pushing ? strafe : 0)
      const blocked = driver.advance(pose, dt, {
        drive, strafe: pushing ? 0 : strafe, steer: clamp(steer, -1, 1),
      }, reducedMotion.matches)
      grip.blocked(blocked)
    }
    const dx = pose.x - oldX, dz = pose.z - oldZ
    const travel = Math.hypot(dx, dz)
    const turn = pose.yaw - lastYaw
    // Only ongoing travel produces wheel noise. A jump to a destination
    // (Skip walk or reduced motion) finishes in one frame.
    audio.roll(walk || destination || driver.moving ? travel / dt : 0, turn / dt)
    const forward = -dx * Math.sin(pose.yaw) - dz * Math.cos(pose.yaw)
    const lastBob = ride.bob
    step(dt, travel, forward, turn, reducedMotion.matches)
    if (travel || turn || ride.bob !== lastBob) dirty = true
    lastYaw = pose.yaw
  }

  function draw(time) {
    frame = 0
    const dt = clamp((time - lastTime) * .001, .001, .05)
    lastTime = time
    if (!paused) move(dt)
    // Keep the register readable alongside the payment panel. Ease the
    // camera offset in on arrival and back out when returning to the aisle.
    const framingTarget = previousAisle && !walk ? 1 : 0
    if (framing !== framingTarget) {
      const k = reducedMotion.matches ? 1 : 1 - Math.exp(-dt * 10)
      framing += (framingTarget - framing) * k
      if (Math.abs(framingTarget - framing) < .002) framing = framingTarget
      dirty = true
    }
    if (dirty) {
      const w = canvas.clientWidth || 1, h = canvas.clientHeight || 1
      const stacked = w <= h || (w <= 840 && h >= 505)
      const dx = stacked ? 0 : Math.min(.21 * w, Math.max(.06 * w, 360 + .32 * h - w / 2))
      const dy = stacked ? clamp(280 - .38 * h, .055 * h, .155 * h) : 0
      camera.setViewOffset(w, h, dx * framing, dy * framing, w, h)
      cartCamera.setViewOffset(w, h, dx * framing, 0, w, h)
    }
    const printing = register.tick(dt, reducedMotion.matches)
    const settling = trolley.tick(dt, reducedMotion.matches, camera.aspect < .9, ride)
    for (const [unit, flight] of returns) {
      flight.elapsed += dt
      if (reducedMotion.matches || flight.elapsed >= flight.duration) {
        world.remove(flight.mesh)
        returns.delete(unit)
        audio.shelf()
        dirty = true
      } else {
        flyToShelf(flight, flight.elapsed / flight.duration)
      }
    }
    camera.position.set(pose.x, 1.453 + ride.bob, pose.z)
    camera.rotation.set(pose.pitch, pose.yaw, 0, 'YXZ')
    trolley.move(ride, baseHeight)
    if (dirty) {
      const showing = pointer.visible
      pointer.visible = false
      floor.visible = false
      world.scale.y = -1
      renderer.setRenderTarget(reflection)
      renderer.clear()
      renderer.render(scene, camera)
      renderer.setRenderTarget(null)
      world.scale.y = 1
      floor.visible = true
      pointer.visible = showing
      dirty = false
    }
    pointer.quaternion.copy(camera.quaternion)
    renderer.clear()
    renderer.render(scene, camera)
    renderer.clearDepth()
    renderer.render(cartScene, cartCamera)
    if (!previousAisle) trolley.alignHandle(handle, cartCamera, canvas.clientWidth, canvas.clientHeight)
    if (returns.size || printing || framingTarget !== framing || settling ||
      (!paused && (walk || destination || driver.moving || ride.settling))) invalidate()
  }

  function go(id) {
    stop()
    resumeShopping()
    const surface = targets.find(id)
    const next = surface ? viewpoint(surface) : { ...entrance }
    highlight(surface)
    next.yaw = faceNear(next.yaw)
    destination = next
    dirty = true
    invalidate()
  }

  const raycaster = new T.Raycaster()
  const ground = new T.Plane(new T.Vector3(0, 1, 0), 0)
  const point = new T.Vector3()
  function aim(event, view) {
    const rect = canvas.getBoundingClientRect()
    raycaster.setFromCamera({
      x: (event.clientX - rect.left) / rect.width * 2 - 1,
      y: 1 - (event.clientY - rect.top) / rect.height * 2,
    }, view)
  }
  function pick(event) {
    aim(event, cartCamera)
    const unit = trolley.hit(raycaster)
    if (unit || previousAisle || trolley.covers(raycaster.ray)) return { unit, blocked: true }
    aim(event, camera)
    return { surface: targets.hit(raycaster.ray) }
  }

  function takeFromShelf(event, surface) {
    activity()
    const unit = onShelfTap(surface.id)
    if (!unit) return
    raycaster.ray.intersectPlane(surface.plane, point)
    origins.set(unit, point.clone())
    if (reducedMotion.matches) return
    const depth = -point.applyMatrix4(camera.matrixWorldInverse).z
    aim(event, cartCamera)
    launches.set(unit.key, shelfFlight(raycaster.ray, depth, trolley.group))
  }

  function putBack(unit) {
    if (!onRemove(unit) || reducedMotion.matches) return
    // Products added from search, deals or the product card have no tap point.
    const origin = origins.get(unit) ?? targets.find(unit.id)?.center
    if (!origin) return
    const mesh = trolley.release(unit)
    if (!mesh) return
    const flight = returnFlight(mesh, origin, camera, cartCamera)
    flyToShelf(flight, 0)
    world.add(mesh)
    returns.set(unit, flight)
    invalidate()
  }

  function down(event) {
    if (event.button || !event.isPrimary || paused || walk || grip.active()) return
    driver.stop()
    const { unit, surface, blocked } = pick(event)
    if (previousAisle && !unit) return
    tooltip.hidden = true
    canvas.focus({ preventScroll: true })
    canvas.setPointerCapture(event.pointerId)
    gesture = { x: event.clientX, y: event.clientY, yaw: pose.yaw, pitch: pose.pitch,
      moved: false, unit, surface, blocked, threshold: event.pointerType === 'touch' ? 10 : 5 }
    if (!unit) destination = null
  }
  function drag(event) {
    if (!event.isPrimary || paused || walk || grip.active()) return
    if (!gesture) {
      const { unit, surface } = pick(event)
      canvas.style.cursor = unit || surface ? 'pointer' : previousAisle ? 'default' : 'grab'
      tooltip.hidden = !(unit || surface) || !!destination || event.pointerType !== 'mouse'
      if (!tooltip.hidden) {
        const item = byId[(unit ?? surface).id]
        tooltip.textContent = unit ? 'Remove 1 × ' + productLabel(item) : 'Add ' + productLabel(item) + ' · ' + formatPrice(item.price)
        tooltip.style.left = clamp(event.offsetX + 16, 8, canvas.clientWidth - tooltip.offsetWidth - 10) + 'px'
        tooltip.style.top = Math.max(event.offsetY - tooltip.offsetHeight - 12, 7) + 'px'
      }
      return
    }
    const dx = event.clientX - gesture.x
    const dy = event.clientY - gesture.y
    if (!gesture.moved && Math.hypot(dx, dy) < gesture.threshold) return
    if (!gesture.moved && !previousAisle) {
      destination = null
      activity()
    }
    gesture.moved = true
    if (previousAisle) return
    canvas.style.cursor = 'grabbing'
    const yaw = gesture.yaw + dx * 2.25 / canvas.clientWidth
    pose.yaw = yaw
    pose.pitch = clamp(gesture.pitch + dy * 1.46 / canvas.clientHeight, -.53, .42)
    dirty = true
    invalidate()
  }
  function up(event) {
    if (!gesture || !event.isPrimary) return
    const { unit, surface, blocked, moved, x, y, threshold } = gesture
    gesture = null
    canvas.style.cursor = previousAisle ? 'default' : 'grab'
    if (moved || paused || walk || Math.hypot(event.clientX - x, event.clientY - y) >= threshold) return
    // Match both ends of a tap. A drag or an item moving under the pointer
    // must never remove a different unit or click through to the aisle.
    const released = pick(event)
    if (blocked || released.blocked) {
      if (unit && unit.key === released.unit?.key) putBack(unit)
      return
    }
    if (surface || released.surface) {
      if (surface && surface.id === released.surface?.id) takeFromShelf(event, released.surface)
      return
    }
    activity()
    if (raycaster.ray.intersectPlane(ground, point)) {
      destination = { ...pose, x: clamp(point.x, aisle.left, aisle.right), z: clamp(point.z, aisle.front, aisle.back) }
      invalidate()
    }
  }
  function scroll(event) {
    if (paused || previousAisle || event.ctrlKey) return
    event.preventDefault()
    if (grip.active()) return
    driver.stop()
    activity()
    const step = clamp(event.deltaY * .006, -1, 1)
    const base = destination || pose
    destination = {
      ...pose,
      x: clamp(base.x - Math.sin(pose.yaw) * step, aisle.left, aisle.right),
      z: clamp(base.z - Math.cos(pose.yaw) * step, aisle.front, aisle.back),
    }
    invalidate()
  }
  function keyDown(event) {
    if (event.code === 'Escape' && grip.active()) return stop()
    if (paused || previousAisle || event.altKey || event.ctrlKey || event.metaKey || event.target.matches('input,textarea,select,[contenteditable]')) return
    if (!['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(event.code)) return
    event.preventDefault()
    if (keys.has(event.code) || event.repeat) return
    if (!keys.size && !grip.active() && ['KeyW', 'ArrowUp'].includes(event.code)) driver.start(pose.yaw)
    activity()
    destination = null
    keys.add(event.code)
    invalidate()
  }
  function stop() {
    audio.roll(0)
    tooltip.hidden = true
    gesture = null
    keys.clear()
    driver.stop()
    if (grip.active()) grip.release()
  }

  const controller = new AbortController()
  const options = { signal: controller.signal }
  const grip = bindHandle(handle, canvas, () => {
    if (paused || previousAisle || walk || gesture || disposed) return false
    destination = null
    activity()
    driver.start(pose.yaw)
    return true
  }, invalidate, options)
  canvas.addEventListener('pointerdown', down, options)
  canvas.addEventListener('pointermove', drag, options)
  canvas.addEventListener('pointerup', up, options)
  canvas.addEventListener('pointerleave', () => { tooltip.hidden = true }, options)
  canvas.addEventListener('pointercancel', stop, options)
  canvas.addEventListener('wheel', scroll, { ...options, passive: false })
  canvas.addEventListener('webglcontextlost', onFailure, options)
  window.addEventListener('keydown', keyDown, options)
  window.addEventListener('keyup', event => {
    if (keys.delete(event.code)) invalidate()
  }, options)
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop() }, options)
  window.addEventListener('blur', stop, options)
  const observer = new ResizeObserver(resize)
  observer.observe(canvas)
  resize()
  return {
    go,
    clearSelection: () => highlight(null),
    checkout,
    resumeShopping,
    skipWalk() {
      if (walk) {
        walk.elapsed = walk.duration
        invalidate()
      }
    },
    updateCart(units, bill, receipt, method, added) {
      tooltip.hidden = true
      // Undo may arrive before landing. Retire the travelling copy before
      // restoring the unit to its basket slot.
      for (const [unit, flight] of returns) {
        if (receipt || units.includes(unit)) {
          world.remove(flight.mesh)
          returns.delete(unit)
        }
      }
      const onLand = added ? () => audio.land(byId[added.id]) : undefined
      const dropping = trolley.setGoods(units, reducedMotion.matches, launches, added, onLand)
      if (dropping) audio.pick()
      else onLand?.()
      launches.clear()
      register.update(bill, receipt, method)
      dirty = true
      invalidate()
    },
    pause(value) {
      paused = value
      if (paused) stop()
      else invalidate()
    },
    dispose() {
      disposed = true
      stop()
      observer.disconnect()
      controller.abort()
      cancelAnimationFrame(frame)
      const resources = new Set(trolley.reusable)
      for (const root of [scene, cartScene]) root.traverse(node => {
        if (node.isInstancedMesh) node.dispose()
        if (node.geometry) resources.add(node.geometry)
        if (node.material) resources.add(node.material)
      })
      for (const mat of [...m.icons, ...m.productMaterials]) resources.add(mat)
      resources.add(m.stone)
      for (const resource of resources) {
        resource.map?.dispose()
        resource.bumpMap?.dispose()
        resource.dispose()
      }
      reflection.dispose()
      renderer.dispose()
    },
  }
}
