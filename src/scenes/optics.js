import { PlaneGeometry, Mesh, MeshBasicMaterial, DoubleSide, Group } from 'three'

// The camera sees two vertical world units at z=0. Project photographs onto
// curved, depth-sampled surfaces and compensate for the original perspective.
export function surface(map, width, height, depth, segments = 84) {
  const geo = new PlaneGeometry(width, height, segments, segments)
  const { position, uv } = geo.attributes
  for (let i = 0; i < position.count; i++) {
    const z = depth(uv.getX(i), 1 - uv.getY(i))
    const scale = 1 - z / 3
    position.setXYZ(i, position.getX(i) * scale, position.getY(i) * scale, z)
  }
  geo.computeVertexNormals()
  const material = new MeshBasicMaterial({
    map,
    transparent: true,
    side: DoubleSide,
    alphaTest: 0.018,
    depthWrite: false,
  })
  material.forceSinglePass = true
  return new Mesh(geo, material)
}

export function group(parent) {
  const g = new Group()
  parent.add(g)
  return g
}

export function randomSeed(seed) {
  return () => ((seed = (Math.imul(seed, 1664525) + 1013904223) | 0) >>> 0) / 4294967296
}
