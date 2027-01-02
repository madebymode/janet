// Keep the API ranks, including ties and gaps left by hidden Slack accounts.
export function standings(users, previous) {
  const ranks = new Map(previous?.map(user => [user.username, user.rank]))
  return users.slice(0, 10).map(user => {
    const prior = ranks.get(user.username)
    return { ...user, change: prior == null ? null : prior - user.rank }
  })
}
