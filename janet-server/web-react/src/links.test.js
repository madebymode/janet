import test from 'node:test'
import assert from 'node:assert/strict'
import { channelPath, dashboardPath, popularPostsPath, profilePath } from './links.js'

test('links retain the selected period and encode names', () => {
  assert.equal(dashboardPath('users', 2026, 5, {}, 'A B'), '/users/2026/A%20B?month=5')
  assert.equal(dashboardPath('popular', 0, 0, { funny_bias: 1 }), '/popular/all?funny_bias=1')
  assert.equal(dashboardPath('activity', 2026, 5, { type: 'negative' }), '/activity/2026?type=negative&month=5')
})

test('channel links filter by stable key and display the resolved name', () => {
  const url = channelPath({ channel_key: 'C1', channel_name: 'design' }, 2026, 3)
  assert.equal(url, '/activity/2026?channel=C1&name=design&month=3')
  assert.equal(channelPath({ channel_name: 'legacy' }, 0, 0), '/activity/all?channel=legacy&name=legacy')
})

test('profiles and popular posts link both ways without carrying unrelated filters', () => {
  assert.equal(popularPostsPath('sam+dev', 2026, 3), '/popular/2026?user=sam%2Bdev&month=3')
  assert.equal(profilePath('sam+dev', 2026, 3), '/users/2026/sam%2Bdev?month=3')
  assert.equal(popularPostsPath('sam', 0, 0), '/popular/all?user=sam')
  assert.equal(profilePath('sam', 0, 0), '/users/all/sam')
})
