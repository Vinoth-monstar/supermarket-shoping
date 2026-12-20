import { ease } from './journey.js'

// A neighbouring shopper walks in the other half of the doorway. Hands rest
// on the grip while the hips and knees move independently of the trolley.
export function makeShopper(T, world, m, cart) {
  const group = new T.Group()
  world.add(group)
  cart.position.set(0, 0, -.986)
  cart.scale.setScalar(.94)
  group.add(cart)
  const skin = m.paint(0xa95833)
  const shirt = m.paint(0xe88920, { roughness: .95 })
  const trousers = m.paint(0x204150)
  const hair = m.paint(0x281915)
  const sole = m.paint(0xe6d9bc)
  const lace = m.paint(0xffe9c1)
  const leather = m.paint(0x7b4125)
  const sphere = new T.SphereGeometry(1, 20, 14)
  const limb = new T.CylinderGeometry(1, 1, 1, 16)
  const up = new T.Vector3(0, 1, 0)
  const vector = new T.Vector3()
  function mesh(parent, shape, material, x, y, z, w, h, d) {
    const item = new T.Mesh(shape, material)
    item.position.set(x,y,z)
    item.scale.set(w,h,d)
    parent.add(item)
    return item
  }
  function oval(parent, material, ...values) { return mesh(parent, sphere, material, ...values) }
  function bone(parent, material, width, taper = 1) {
    const shape = taper === 1 ? limb : new T.CylinderGeometry(taper, 1, 1, 20)
    const part = mesh(parent, shape, material, 0,0,0, width,1,width)
    return (a, b) => {
      vector.subVectors(b,a)
      part.position.lerpVectors(a,b,.5)
      part.scale.y = vector.length()
      part.quaternion.setFromUnitVectors(up, vector.normalize())
    }
  }
  const body = new T.Group()
  group.add(body)
  const shape = new T.LatheGeometry([[.01,.804],[.155,.804],[.193,.84],[.182,.96],[.175,1.12],[.205,1.29],[.182,1.35],[.072,1.404],[.005,1.406]].map(xy=>new T.Vector2(...xy)), 32)
  mesh(body,shape,shirt,0,0,-.023,1,1,.724).rotation.x = -.045
  oval(body,skin,0,1.418,-.082,.067,.135,.068)
  oval(body,skin,0,1.562,-.088,.116,.148,.122)
  oval(body,hair,0,1.61,-.059,.134,.148,.144)
  oval(body,hair,0,1.571,.036,.103,.102,.073)
  oval(body,hair,.012,1.691,.093,.086,.092,.079)
  oval(body,leather,0,1.631,.08,.072,.019,.057)
  for (const side of [-1,1]) {
    oval(body,skin,side*.117,1.554,-.054,.018,.031,.016)
    oval(body,lace,side*.12,1.534,-.042,.012,.012,.012)
  }
  // Canvas cross-body bag and visible piping.
  bone(body,leather,.017)(new T.Vector3(-.151,1.361,-.01),new T.Vector3(-.076,1.294,.069))
  bone(body,leather,.015)(new T.Vector3(-.076,1.294,.069),new T.Vector3(.183,.99,.082))
  oval(body,leather,.187,.956,.024,.077,.149,.113)
  oval(body,sole,.202,.978,.027,.068,.132,.106)

  function leg(side) {
    const x = side*.102
    const thigh = bone(group,trousers,.095,.82)
    const shin = bone(group,trousers,.079,.76)
    const knee = oval(group,trousers,x,.48,0,.079,.078,.078)
    const shoe = new T.Group()
    group.add(shoe)
    oval(shoe,sole,0,.026,-.049,.065,.028,.135)
    oval(shoe,lace,0,.063,-.04,.063,.044,.123)
    oval(shoe,trousers,0,.102,.01,.057,.049,.068)
    const heel = new T.Vector3(), hip = new T.Vector3()
    return (phase, stride, rise) => {
      const swing = Math.max(0, -Math.sin(phase))
      heel.set(x,.115 + .098*swing*stride,.178*Math.cos(phase)*stride + side*.037*(1-stride))
      hip.set(x,.865+rise,-.003)
      const bend = Math.sqrt(Math.max(.002, .39**2 - hip.distanceToSquared(heel)/4))
      knee.position.lerpVectors(hip,heel,.5)
      knee.position.z -= bend
      thigh(hip,knee.position)
      shin(knee.position,heel)
      shoe.position.copy(heel)
      shoe.position.y -= .115
      shoe.rotation.x = -.22*swing*stride
    }
  }
  const legs = [leg(-1),leg(1)]
  for (const side of [-1,1]) {
    const shoulder = new T.Vector3(side*.173,1.304,-.082)
    const elbow = new T.Vector3(side*.228,1.077,-.238)
    const palm = new T.Vector3(side*.214,1.017,-.529)
    oval(group,shirt,...shoulder.toArray(),.078,.078,.078)
    bone(group,skin,.054,.82)(shoulder,elbow)
    bone(group,shirt,.081,.84)(shoulder,shoulder.clone().lerp(elbow,.69))
    oval(group,skin,...elbow.toArray(),.046,.048,.047)
    bone(group,skin,.047,.72)(elbow,palm)
    oval(group,skin,...palm.toArray(),.051,.047,.057)
  }
  mesh(group, new T.PlaneGeometry(),m.contact,0,.012,0,1.02,1.13,1).rotation.x = -Math.PI/2
  return progress => {
    group.visible = progress < .91
    if (!group.visible) return
    const walking = ease(progress,.075,.89)
    const stride = Math.min(1,walking*16,(1-walking)*14)
    const phase = 2*Math.PI*walking*5.5
    const rise = .015*(1-Math.cos(phase*2))*stride
    body.position.y = rise
    body.rotation.z = .011*Math.sin(phase)*stride
    group.position.set(1.145-.218*ease(progress,.11,.29)+1.22*ease(progress,.62,.89),0,15.24-7.52*walking)
    group.rotation.y = .16*(1-ease(progress,.11,.3))-.59*ease(progress,.62,.89)
    legs.forEach((leg,i)=>leg(phase+i*Math.PI,stride,rise))
  }
}
