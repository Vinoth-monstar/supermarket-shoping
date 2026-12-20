// A tray is modelled face-up in local XY. Shelf stock, moving items and
// trolley items all use these same pieces, including the clear lid and seal.
export function producePacks(T, m, store) {
  const my = store.market === 'my'
  const { apple, round } = m.fruitShapes
  const small = new T.SphereGeometry(1, 10, 7)
  const flat = new T.PlaneGeometry()
  const twig = new T.CylinderGeometry(.009, .006, .06, 6)
  const stem = m.paint(0x634421)
  const leaf = m.paint(0x54862a)
  const liner = m.paint(0x284333, { roughness: .85 })
  const rim = m.paint(0xd8e4da, { roughness: .26 })
  const clear = new T.MeshPhongMaterial({
    color: 0xe1f6ff, specular: 0xffffff, shininess: 82, opacity: .105, transparent: true, depthWrite: false,
  })
  const glint = new T.MeshBasicMaterial({ color: 0xf3ffff, transparent: true, opacity: .72, depthWrite: false })
  const skin = color => m.paint(color, { roughness: .39 })
  const red = skin(0xe12613), yellow = skin(0xfbc72a), green = skin(0x6e992d)
  const colours = {
    guava: 0xadd343, pomegranate: my ? 0xe32864 : 0xa61b2a, papaya: my ? 0xbacf44 : 0xffac27,
    grapes: 0x473455, kiwi: 0xa17d45, onion: 0xc44c72, potato: 0xdda652, capsicum: 0x39843e,
    cucumber: 0x498331, bhindi: 0x73a334, carrot: 0xff761e, garlic: 0xffefd5, cauliflower: 0xfff4cf,
  }

  function rounded(w, h, r, depth, bevel) {
    const x = w / 2, y = h / 2
    const s = new T.Shape()
    s.moveTo(-x + r, -y)
    s.lineTo(x - r, -y)
    s.quadraticCurveTo(x, -y, x, -y + r)
    s.lineTo(x, y - r)
    s.quadraticCurveTo(x, y, x - r, y)
    s.lineTo(-x + r, y)
    s.quadraticCurveTo(-x, y, -x, y - r)
    s.lineTo(-x, -y + r)
    s.quadraticCurveTo(-x, -y, -x + r, -y)
    return new T.ExtrudeGeometry(s, {
      depth, bevelSegments: 2, bevelSize: bevel, bevelThickness: bevel, curveSegments: 4,
    })
  }
  const base = rounded(.97, .84, .09, .072, .013)
  const well = rounded(.919, .79, .08, .016, .008)
  const lid = rounded(.924, .797, .086, .27, .022)
  const edge = rounded(.977, .847, .094, .014, .007)
  // Continuous piping catches the ceiling lights around the clear window.
  const lip = new T.TubeGeometry(new T.CatmullRomCurve3([
    [-.39,.4], [.39,.4], [.455,.375], [.47,.31], [.47,-.31], [.455,-.375], [.39,-.4], [-.39,-.4],
    [-.455,-.375], [-.47,-.31], [-.47,.31], [-.455,.375],
  ].map(([x,y]) => new T.Vector3(x,y,0)), true, 'catmullrom', .22), 48, .011, 5, true)
  const rib = new T.CylinderGeometry(.006, .008, .302, 5)
  const bend = new T.TubeGeometry(new T.QuadraticBezierCurve3(
    new T.Vector3(-.36,.053,0), new T.Vector3(.02,-.18,0), new T.Vector3(.35,.106,0)
  ), 12, .064, 8)
  const cache = new Map()
  const seals = new Map()

  function model(id) {
    if (cache.has(id)) return cache.get(id)
    const { packSize } = store.byId[id]
    const tray = new T.Group()
    function part(geometry, material, x, y, z, sx = 1, sy = sx, sz = sx, roll = 0) {
      const mesh = new T.Mesh(geometry, material)
      mesh.position.set(x, y, z)
      mesh.scale.set(sx, sy, sz)
      mesh.rotation.z = roll
      tray.add(mesh)
      return mesh
    }
    part(base, rim, 0, 0, -.19)
    part(edge, rim, 0, 0, -.119)
    part(well, liner, 0, 0, -.106)
    const flesh = colours[id] ? skin(colours[id]) : green

    // Counts are visible in the tray. Weight-based packs use representative
    // arrangements suited to the shape of the produce.
    const count = / pcs?$/.test(packSize) ? parseInt(packSize, 10) : null
    if (id === 'grapes' || id === 'cauliflower') {
      const cauliflower = id === 'cauliflower'
      for (let i = 0; i < 33; i++) {
        const angle = i * 2.4, r = Math.sqrt(i / 33)
        const radius = cauliflower ? .106 : .081
        part(small, flesh, .345 * r * Math.cos(angle), .04 + .272 * r * Math.sin(angle),
          .098 - r * .095, radius, radius, radius)
      }
    } else if (id === 'bananas') {
      for (let i = 0; i < 4; i++) {
        part(bend, yellow, 0, .267 - i * .14, .014 + i * .014, 1, 1, 1, -.09)
        part(small, stem, -.36, .35 - i * .14, .014 + i * .014, .02, .039, .034)
      }
    } else if (id === 'palak') {
      for (let i = 0; i < 17; i++) {
        const a = i * 2.4, r = Math.sqrt(i / 17)
        part(small, i % 3 ? leaf : green, .31 * r * Math.cos(a), .06 + .23 * r * Math.sin(a),
          .095 - r * .092, .09, .157, .042, a)
      }
    } else if (['cucumber', 'bhindi', 'carrot'].includes(id)) {
      const n = id === 'bhindi' ? 8 : id === 'carrot' ? 5 : 4
      for (let i = 0; i < n; i++) {
        const x = (i - (n - 1) / 2) * .81 / n
        part(round, flesh, x, .04, .02, .41 / n, .334, .41 / n, -.055 + i % 2 * .09)
        part(small, leaf, x, .353, .02, .029, .026, .025)
      }
    } else {
      const n = count ?? (id === 'papaya' ? 1 : id === 'capsicum' ? 3 : id === 'garlic' ? 8 : 6)
      const cols = n === 1 ? 1 : n === 4 ? 2 : n === 8 ? 4 : 3
      const rows = Math.ceil(n / cols)
      const fruit = id === 'apples' || id === 'ambri'
      const material = fruit ? m.apple : id === 'mosambi' ? m.mango : id === 'oranges' ? m.orange : id === 'tomato' ? red : flesh
      for (let i = 0; i < n; i++) {
        const row = Math.floor(i / cols)
        const inRow = Math.min(cols, n - row * cols)
        const x = (i % cols - (inRow - 1) / 2) * .86 / cols
        const y = .045 + ((rows - 1) / 2 - row) * .655 / rows
        const rx = Math.min(.43 / cols, .34 / rows, .32)
        const tall = id === 'kiwi' || id === 'capsicum' || id === 'mosambi'
        const ry = Math.min(.32 / rows, rx * (tall ? 1.4 : 1.05))
        const angle = Math.sin(i * 4 + 1) * .21
        const mat = my && id === 'capsicum' ? [green, yellow, red][i] : material
        const ball = part(fruit ? apple : round, mat, x, y, .046, rx, ry, Math.min(rx, .14), angle)
        ball.rotation.x = fruit ? .47 : .15
        ball.rotation.y = i * 1.72
        if (id === 'onion' || id === 'garlic') {
          part(small, flesh, x, y + ry * .8, .053, .03, .046, .036, angle)
        }
        if (id === 'capsicum') {
          for (const side of [-1, 1]) part(round, mat, x + side * .06, y, .086, .067, .162, .087, .06 * side)
        }
        if (fruit || id === 'tomato' || id === 'capsicum' || id === 'guava') {
          const top = y + ry * .71
          part(twig, stem, x, top, .131, 1, 1, 1, angle + .16)
          part(small, leaf, x + .031, top + .006, .146, .052, .018, .011, angle + .36)
          if (id === 'tomato') part(small, leaf, x - .025, top, .149, .051, .018, .01, -.6)
        }
      }
    }
    part(lid, clear, 0, 0, -.083)
    part(lip, glint, 0, 0, .206)
    for (const x of [-.463, .463]) {
      for (const y of [-.32, .32]) part(rib, glint, x, y, .049).rotation.x = Math.PI / 2
    }
    if (!seals.has(packSize)) seals.set(packSize, m.sign(packSize, 448, 134, 97, '#075338', '#fffbee', 24))
    part(flat, seals.get(packSize), 0, -.278, .216, .57, .17, 1)
    tray.updateMatrixWorld()
    cache.set(id, tray)
    return tray
  }

  // Batch repeated shelf pieces by material. Keep the trolley copy as one
  // pickable group so tapping the lid or any fruit removes the entire pack.
  const anchor = new T.Object3D()
  function stock(addMatrix, target, id, x, y, z, width, tilt, roll = 0) {
    anchor.position.set(x, y, z)
    anchor.rotation.set(tilt, Math.PI / 2, roll, 'YXZ')
    anchor.scale.setScalar(width)
    anchor.updateMatrix()
    // At a shallow angle a single flat aisle target can select the next bay.
    // Start each pick and return on the visible face of the actual lid.
    const face = new T.Vector3(0, 0, .21).applyMatrix4(anchor.matrix)
    target(id, face.x, face.y, face.z, width * .95, width * .83, Math.PI / 2, tilt)
    for (const part of model(id).children) {
      addMatrix(part.geometry, part.material, new T.Matrix4().multiplyMatrices(anchor.matrix, part.matrix))
    }
  }
  function pick(id, width) {
    const item = model(id).clone()
    for (const part of item.children) {
      part.scale.multiplyScalar(width)
      part.position.multiplyScalar(width)
    }
    return item
  }
  return { stock, pick }
}
