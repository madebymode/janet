// Keep the API ranks, including ties and gaps left by hidden Slack accounts.
export function standings(users, previous) {
  const ranks = new Map(previous?.map(user => [user.username, user.rank]))
  return users.slice(0, 10).map(user => {
    const prior = ranks.get(user.username)
    return { ...user, change: prior == null ? null : prior - user.rank }
  })
}

// Keep one row per person across the replay, including years outside the top ten.
export function replayFrames(years, results) {
  const people = new Map()
  let peak = 1
  const frames = years.map((year, index) => {
    const rows = standings(results[year], results[years[index - 1]])
    for (const user of rows) {
      people.set(user.username, user)
      peak = Math.max(peak, user.total_points)
    }
    return rows
  })
  const slots = Math.max(...frames.map(rows => rows.length))
  return frames.map(rows => {
    const visible = new Map(rows.map((user, position) => [user.username, { ...user, position }]))
    const entries = [...people.values()].map(user => visible.get(user.username) ?? { ...user, position: slots })
    return { rows: entries, count: rows.length, slots, peak }
  })
}
