import { Bone, Color, Group, type Object3D } from 'three'
import { clamp } from './dynamics.ts'
import { egg, loft, ring, Sculpt, sides, thread } from './sculpt.ts'
import type { Outfit } from './types.ts'

function bill(s: Sculpt, low: boolean) {
  const edges = low ? 12 : 32
  const bill = loft([
    [-.94, -.17, 0, .001], [-.933, -.149, .017, .024], [-.906, -.127, .036, .036],
    [-.836, -.104, .055, .029], [-.654, -.076, .071, .031],
    [-.378, -.041, .095, .042], [-.219, -.013, .122, .06], [-.124, -.022, .073, .027],
  ], edges)
  s.add(bill, (x, y, z) => {
    const yellow = new Color(0xf88627).lerp(new Color(0xffcc4c), clamp((y - .126 * z + .01) * 15))
    return yellow.lerp(new Color(0xc73520), clamp((-z - .84) * 14))
  }, 'bill')
  const pouch = loft([
    [-.924, -.136, .008, .004], [-.868, -.152, .04, .028], [-.7, -.176, .066, .068],
    [-.517, -.192, .096, .112], [-.356, -.182, .129, .133], [-.196, -.133, .143, .121],
    [-.07, -.096, .11, .073], [.004, -.1, .023, .017],
  ], edges)
  s.add(pouch, (x, y, z) => {
    const warm = new Color(0xe3542f).lerp(new Color(0xffbb39), clamp((y + .311) * 4.65))
    const fold = .966 + .034 * Math.sin(144 * y - 21 * z - .82 * Math.sin(z * 8))
    return warm.multiplyScalar(fold)
  }, 'bill')
  for (const d of sides) {
    const lip = thread([
      [d * .117, .011, -.097], [d * .12, -.036, -.17], [d * .109, -.073, -.346],
      [d * .076, -.094, -.573], [d * .052, -.13, -.837], [d * .021, -.147, -.916],
    ], .0058)
    s.add(lip, 0x983613, 'silk')
    if (low) continue
    s.add(egg([d * .102, .006, -.251], [.011, .005, .029]).rotateX(.04), 0x703322, 'silk')
    s.add(thread([[d * .097, .019, -.202], [d * .08, .01, -.287], [d * .021, -.076, -.833]], .003), 0xffdd85, 'silk')
  }
}

function iris(parent: Group, side: number, low: boolean) {
  const socket = new Group()
  parent.add(socket)
  socket.position.set(.163 * side, .044, -.104)
  socket.rotation.y = side * .43
  socket.scale.x = side
  const orbit = new Sculpt()
  orbit.add(egg([-.009, .002, .004], [.048, .079, .092]), 0xf3b24e)
  orbit.add(ring([.021, 0, 0], .06, .009), 0x613923, 'silk')
  orbit.mount(socket, !low)
  const eye = new Group()
  socket.add(eye)
  const s = new Sculpt()
  s.add(egg([.023, 0, 0], [.033, .058, .06]), 0xfff6d7, 'glass')
  s.add(egg([.041, 0, -.013], [.026, .048, .045]), 0x162231, 'glass')
  s.add(egg([.046, 0, -.015], [.023, .042, .039]), 0x3e7988, 'glass')
  s.add(egg([.053, .002, -.018], [.022, .034, .032]), 0x060c17, 'glass')
  s.add(egg([.074, .018, -.028], [.005, .012, .012], 10), 0xffffff, 'glass')
  s.add(egg([.074, -.013, -.004], [.003, .005, .005], 8), 0xe7fbff, 'glass')
  s.mount(eye, false)
  return eye
}

function crest(s: Sculpt, low: boolean) {
  for (let i = -4; i <= 4; i++) {
    const width = Math.abs(i)
    const plume = loft([
      [-.095, .135, 0, 0], [-.032, .175, .031, .031], [.078, .213, .033, .03],
      [.165, .216, .023, .019], [.202 + .044 * Math.cos(i * 5), .234, .001, 0],
    ], low ? 6 : 12, 3)
    plume.rotateX(.122 * width).translate(.028 * i, -.0035 * width ** 2, 0)
    s.add(plume, (x, y, z) => new Color(0xfff8de).lerp(new Color(0xe6bb78), clamp(z * 3.2)), 'wing')
  }
}

function equipment(s: Sculpt, o: Outfit, low: boolean) {
  if (o.helmet) {
    const paint = [0, 0xf73718, 0xf6f7ee, 0x173b6d][o.helmet]
    const shell = loft([
      [-.276, .097, .02, .006], [-.209, .147, .173, .058], [-.073, .188, .232, .114],
      [.092, .167, .218, .134], [.23, .102, .167, .087], [.327, .039, .017, .012],
    ])
    s.add(shell, (x, y, z) => new Color(Math.abs(x) < .024 ? 0xf8e09a : paint), 'lacquer')
    for (const d of sides) {
      s.add(thread([[d * .194, .104, .009], [d * .155, -.055, -.018], [d * .06, -.135, -.069]], .013), 0x24282c)
      if (low) continue
      for (let j = 0; j < 3; j++) {
        const x = d * (.069 + j * .045)
        s.add(egg([x, .274 - j * .019, -.015], [.014, .02, .122]), 0x14202c)
      }
    }
  }
  if (o.glasses) {
    const color = [0, 0x1b2535, 0xcf682b, 0x168bab][o.glasses]
    for (const d of sides) {
      const z = -.127, angle = d * .48
      s.add(egg([d * .263, .049, z], [.025, .085, .111]).rotateY(angle).translate(d * .055, 0, .108), color, 'glass')
      s.add(thread([[d * .175, .017, .14], [d * .246, .088, .003], [d * .196, .097, -.185], [0, .067, -.255]], .012), 0x14202d, 'silk')
    }
  }
}

export function face(skull: Bone, outfit: Outfit, low: boolean) {
  const face = new Group()
  skull.add(face)
  const s = new Sculpt()
  bill(s, low)
  const eyes: Object3D[] = []
  if (!outfit.helmet) crest(s, low)
  if (!outfit.glasses && low) {
    for (const d of sides) {
      s.add(egg([d * .168, .044, -.104], [.049, .069, .069], 9), 0xf3b24e)
      s.add(egg([d * .194, .044, -.115], [.044, .058, .053], 9), 0x18202d)
      s.add(egg([d * .229, .063, -.131], [.012, .012, .012], 7), 0xffffff)
    }
  } else if (!outfit.glasses) for (const d of sides) eyes.push(iris(face, d, low))
  equipment(s, outfit, low)
  s.mount(face, !low)
  return eyes
}
