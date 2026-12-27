import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fillArea } from './coloring.mjs'

function pixels(values) {
  return new Uint8ClampedArray(values.flatMap(value => [value, value, value, 255]))
}

test('fills a bounded region without crossing outlines', () => {
  const original = pixels([255, 0, 255, 255, 0, 255])
  const painted = original.slice()
  assert.equal(fillArea(original, painted, 3, 2, 0, 0, [255, 0, 0]), true)
  assert.deepEqual([...painted], [
    255, 0, 0, 255, 0, 0, 0, 255, 255, 255, 255, 255,
    255, 0, 0, 255, 0, 0, 0, 255, 255, 255, 255, 255
  ])
})

test('recolors a black area and restores it to white without changing the outline', () => {
  const original = pixels([255, 0, 255])
  const painted = original.slice()
  fillArea(original, painted, 3, 1, 0, 0, [0, 0, 0])
  fillArea(original, painted, 3, 1, 0, 0, [255, 255, 255])
  assert.deepEqual(painted, original)
})

test('preserves shaded edges, ignores outlines and does not wrap across rows', () => {
  const original = pixels([0, 200, 200, 0])
  const painted = original.slice()
  assert.equal(fillArea(original, painted, 2, 2, 0, 0, [255, 0, 0]), false)
  assert.equal(fillArea(original, painted, 2, 2, -1, 0, [255, 0, 0]), false)
  fillArea(original, painted, 2, 2, 1, 0, [255, 0, 0])
  assert.deepEqual([...painted], [0, 0, 0, 255, 200, 0, 0, 255, 200, 200, 200, 255, 0, 0, 0, 255])
})
