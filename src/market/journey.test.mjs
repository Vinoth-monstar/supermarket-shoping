import assert from 'node:assert/strict'
import test from 'node:test'
import { aisle } from './drive.js'
import { counter, doorstep, doorOpening, entrance, gripProgress, nearYaw, outside, shopfront, tillView, walkPose } from './journey.js'

function sameView(actual, expected) {
  for (const key of ['x', 'z', 'pitch']) {
    assert.ok(Math.abs(actual[key] - expected[key]) < 1e-8, key)
  }
  assert.ok(Math.abs(nearYaw(actual.yaw, expected.yaw) - actual.yaw) < 1e-8, 'direction')
}

test('taking a trolley, skipping walks and leaving all land at the correct viewpoints', () => {
  sameView(walkPose('enter', 0), shopfront)
  sameView(walkPose('enter', 1), entrance)
  assert.ok(entrance.x > aisle.left && entrance.x < aisle.right && entrance.z < aisle.back)
  sameView(walkPose('checkout', 1, entrance), tillView)
  sameView(walkPose('exit', 0, tillView), tillView)
  sameView(walkPose('exit', 1, tillView), outside)
  assert.ok(shopfront.z > doorstep && outside.z > doorstep && tillView.z < doorstep)
})

test('entry takes one continuous grip before the doors open and holds it through the aisle', () => {
  assert.equal(gripProgress(shopfront.z), 0)
  assert.equal(gripProgress(entrance.z), 1)
  let previous = shopfront
  let previousGrip = 0
  let tookHandle = false
  for (let frame = 1; frame <= 240; frame++) {
    const pose = walkPose('enter', frame / 240)
    const grip = gripProgress(pose.z)
    assert.ok(pose.z <= previous.z)
    assert.ok(grip >= previousGrip && grip - previousGrip < .06)
    if (grip > 0 && grip < 1) {
      tookHandle = true
      assert.equal(Math.abs(pose.x), 0)
      assert.equal(pose.yaw, 0)
    }
    if (doorOpening(pose.z) > 0) assert.equal(grip, 1)
    previous = pose
    previousGrip = grip
  }
  assert.ok(tookHandle)
})

test('the sliding doors are fully open before the trolley crosses in either direction', () => {
  assert.equal(doorOpening(shopfront.z), 0)
  for (const pose of [entrance, tillView, outside]) assert.equal(doorOpening(pose.z), 0)
  for (const leg of ['enter', 'exit']) {
    let crossed = false
    for (let frame = 0; frame <= 240; frame++) {
      const t = frame / 240
      const { x, z } = walkPose(leg, t, tillView)
      if (Math.abs(z - doorstep) < 1.5) {
        crossed = true
        assert.ok(Math.abs(x) < 1.1)
        assert.equal(doorOpening(z), 1)
      }
      if (leg === 'exit' && x > 2) assert.ok(z < counter.z - .6)
    }
    assert.ok(crossed)
  }
})

test('checkout and its reverse stay clear of shelves from every aisle corner after steering', () => {
  for (const x of [aisle.left, aisle.right]) {
    for (const z of [aisle.front, aisle.back]) {
      for (const yaw of [-14, -Math.PI, 0, 1.6, 19]) {
        const start = { x, z, yaw, pitch: -.3 }
        let last = start
        sameView(walkPose('checkout', 0, start), start)
        for (let frame = 1; frame <= 240; frame++) {
          const pose = walkPose('checkout', frame / 240, start)
          if (pose.z < 7.6) assert.ok(pose.x >= aisle.left && pose.x <= aisle.right)
          assert.ok(Math.abs(pose.yaw - last.yaw) < .09)
          last = pose
        }
        sameView(last, tillView)
        sameView(walkPose('exit', 0, last), last)
      }
    }
  }
})
