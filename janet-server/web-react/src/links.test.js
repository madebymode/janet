import test from 'node:test'
import assert from 'node:assert/strict'
import { channelPath, dashboardPath } from './links.js'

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
