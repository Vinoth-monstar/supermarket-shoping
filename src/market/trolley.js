import { byId } from '../lib/catalog'
import { parts } from './materials.js'

export function makeTrolley(T, m) {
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
  finish()

  const contents = new T.Group()
  group.add(contents)
  const slots = [
    [-.126, -.324, -.999, .286, .14], [.107, -.322, -1.004, .281, -.07],
    [.004, -.335, -.878, .178, -.15], [-.20, -.319, -.878, .156, .22],
    [.204, -.326, -.896, .181, .1], [-.095, -.332, -.819, .165, -.28],
    [.116, -.337, -.825, .154, .18], [-.026, -.281, -.948, .173, -.2],
  ]
  const label = new T.PlaneGeometry()
  const twig = new T.CylinderGeometry(.004, .003, .04, 8)
  const stem = m.paint(0x512c11)
  const leaf = m.paint(0x3b801e)
  const skins = Object.fromEntries(Object.entries({
    guava: 0x9dba46, pomegranate: 0x9c2133, papaya: 0xffb13a, grapes: 0x523367, kiwi: 0x966336,
    onion: 0xc67289, tomato: 0xe43c21, potato: 0xcc9b57, capsicum: 0x63972a, cucumber: 0x377838,
    bhindi: 0x649029, carrot: 0xff731f, garlic: 0xeedac7, cauliflower: 0xfff5ca,
  }).map(([id, color]) => [id, m.paint(color, { vertexColors: true, roughness: .52 })]))
  const reusable = [label, twig, stem, leaf, ...Object.values(skins)]
  const shadow = new T.MeshBasicMaterial({ color: 0x28261c, transparent: true, opacity: .16, depthWrite: false })
  const base = new T.Mesh(new T.PlaneGeometry(.555, .41), shadow)
  base.rotation.x = -Math.PI / 2
  base.position.set(0, -.479, -.9)
  group.add(base)

  function makeItem(id, size) {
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
        const height = id === 'papaya' ? .102 : id === 'tomato' ? .062 : .078
        piece(round, skin, [0, 0, 0], [.07, height, .064]).rotation.z = .24
        if (['guava', 'tomato', 'capsicum'].includes(id)) {
          piece(round, leaf, [-.01, height, 0], [.03, .01, .015]).rotation.z = -.2
        }
      }
    } else {
      const img = m.packs[index]
      const scale = Math.min(Math.min(size, .205) / img.width, .248 / img.height)
      piece(label, m.productMaterials[index], [0, 0, 0], [img.width * scale, img.height * scale, 1])
    }
    return item
  }

  function setGoods(ids) {
    contents.clear()
    ids.slice(-slots.length).forEach((id, i) => {
      const [x, y, z, size, roll] = slots[i]
      const item = makeItem(id, size)
      const tall = byId[id].tile >= 20
      item.position.set(x, y - (!tall && i < 2 ? .04 : 0), z)
      item.rotation.z = roll
      contents.add(item)
    })
  }
  return { group, setGoods, reusable }
}
