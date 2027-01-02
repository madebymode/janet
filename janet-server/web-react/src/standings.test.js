import test from 'node:test'
import assert from 'node:assert/strict'
import { standings } from './standings.js'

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
