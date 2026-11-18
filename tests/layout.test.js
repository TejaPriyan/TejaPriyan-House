import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  TREES,
  TREES2,
  CAMPFIRE_POS,
  PLAYER_RADIUS,
  PLAYER_BOUNDS,
  walls,
  objects,
  yardColliders,
  toColliderBox,
  colliders,
  hitsCollider,
  clampPlayerPos,
  resolvePlayerMove,
} from '../src/world/layout.js'
import { portfolio } from '../src/config/portfolio.js'

describe('layout collision helpers', () => {
  it('toColliderBox computes expected AABB bounds', () => {
    const box = toColliderBox({ pos: [4, 1, -2], size: [2, 3, 4] })
    assert.deepEqual(box, { x0: 3, x1: 5, z0: -4, z1: 0 })
  })

  it('hitsCollider respects player radius and ignores open paths', () => {
    const single = [toColliderBox({ pos: [0, 0, 0], size: [2, 1, 2] })]
    assert.equal(hitsCollider(0, 0, PLAYER_RADIUS, single), true)
    assert.equal(hitsCollider(1 + PLAYER_RADIUS - 0.01, 0, PLAYER_RADIUS, single), true)
    assert.equal(hitsCollider(1 + PLAYER_RADIUS + 0.01, 0, PLAYER_RADIUS, single), false)

    // Spawn point, porch, front door, and front brick path must stay walkable
    for (const [x, z] of [[0, 12], [0, 10], [0, 8], [0, 6.5], [0, 5], [0, 3]]) {
      assert.equal(hitsCollider(x, z), false, `expected (${x}, ${z}) to be walkable`)
    }
  })

  it('yard colliders cover campfire, pond, bench, and all trees within player bounds', () => {
    assert.equal(hitsCollider(CAMPFIRE_POS[0], CAMPFIRE_POS[2]), true, 'campfire should collide')
    assert.equal(hitsCollider(9, 10), true, 'pond should collide')
    assert.equal(hitsCollider(-8, 8), true, 'bench should collide')

    for (const [x, z] of [...TREES, ...TREES2]) {
      assert.equal(hitsCollider(x, z), true, `tree at (${x}, ${z}) should collide`)
    }

    assert.equal(yardColliders.length, 3 + TREES.length + TREES2.length)
    assert.equal(colliders.length, walls.length + objects.filter((o) => o.solid).length + yardColliders.length)

    for (const yc of yardColliders) {
      const [x, , z] = yc.pos
      assert.ok(x >= PLAYER_BOUNDS.minX && x <= PLAYER_BOUNDS.maxX, `${yc.id} x=${x} within bounds`)
      assert.ok(z >= PLAYER_BOUNDS.minZ && z <= PLAYER_BOUNDS.maxZ, `${yc.id} z=${z} within bounds`)
    }
  })

  it('resolvePlayerMove slides along blocked axes and clamps to player bounds', () => {
    const box = [toColliderBox({ pos: [0, 0, -2], size: [2, 1, 1] })]
    // Approaching straight into -Z wall from z = -1.14 (just outside -1.5 + 0.35 = -1.15)
    const slid = resolvePlayerMove(0, -1.14, 2, -2, 0.1, PLAYER_RADIUS, box)
    assert.ok(slid.x > 0, 'X movement should succeed while Z is blocked')
    assert.equal(slid.z, -1.14, 'Z should stop at blocked collider')
    assert.equal(slid.vz, 0, 'blocked Z velocity should reset to 0')
    assert.equal(slid.vx, 2, 'unblocked X velocity should be preserved')

    // Clamping to outer yard bounds
    assert.deepEqual(clampPlayerPos(-99, 99), [PLAYER_BOUNDS.minX, PLAYER_BOUNDS.maxZ])
    const clamped = resolvePlayerMove(19.9, 15.9, 5, 5, 0.1, PLAYER_RADIUS, [])
    assert.equal(clamped.x, PLAYER_BOUNDS.maxX)
    assert.equal(clamped.z, PLAYER_BOUNDS.maxZ)
  })

  it('ensures object IDs are unique and geometry arrays are valid', () => {
    const ids = objects.map((o) => o.id)
    assert.equal(new Set(ids).size, ids.length, 'object IDs must be unique')
    for (const o of objects) {
      assert.equal(o.pos.length, 3, `${o.id} pos must have 3 coordinates`)
      assert.equal(o.size.length, 3, `${o.id} size must have 3 dimensions`)
    }
  })

  it('keeps discovery IDs consistent between objects and portfolio config', () => {
    const validIds = new Set(portfolio.discoveries.map((d) => d.id))
    const objectDiscoveries = new Set(objects.map((o) => o.discovery).filter(Boolean))
    for (const id of objectDiscoveries) {
      assert.ok(validIds.has(id), `object discovery "${id}" exists in portfolio.discoveries`)
    }
    for (const id of validIds) {
      assert.ok(objectDiscoveries.has(id) || id === 'lab', `discovery "${id}" is reachable`)
    }
  })
})
