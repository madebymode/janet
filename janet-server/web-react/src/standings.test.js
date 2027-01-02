import test from 'node:test'
import assert from 'node:assert/strict'
import { replayFrames, standings } from './standings.js'

test('movement uses usernames and preserves tied ranks and gaps', () => {
  const users = ['a', 'b', 'c', 'd'].map((username, i) => ({
    username, display_name: 'Sam', rank: [2, 2, 4, 5][i]
  }))
  const previous = [
    { username: 'c', rank: 4 }, { username: 'b', rank: 1 }, { username: 'a', rank: 12 }
  ]
  assert.deepEqual(standings(users, previous).map(u => u.change), [10, -1, 0, null])
  assert.ok(standings(users).every(u => u.change === null))
})

test('shows at most ten visible entries and handles empty years', () => {
  assert.equal(standings(Array.from({ length: 20 }, (_, i) => ({ rank: i + 1 }))).length, 10)
  assert.deepEqual(standings([]), [])
})

test('replay keeps row identity, height and scale through swaps, exits and empty years', () => {
  const a = { username: 'a', total_points: 80, rank: 1 }
  const b = { username: 'b', total_points: 20, rank: 2 }
  const frames = replayFrames([2023, 2024, 2025, 2026, 2027], {
    2023: [a, b], 2024: [{ ...b, rank: 1, total_points: 120 }, { ...a, rank: 2 }],
    2025: [a], 2026: [], 2027: [a, b]
  })
  for (const frame of frames) {
    assert.deepEqual(frame.rows.map(row => row.username), ['a', 'b'])
    assert.equal(frame.slots, 2)
    assert.equal(frame.peak, 120)
  }
  assert.deepEqual(frames.map(frame => frame.rows.map(row => row.position)),
    [[0, 1], [1, 0], [0, 2], [2, 2], [0, 1]])
})
