export function dashboardPath(tab, year, month, filters = {}, username = '') {
  const params = new URLSearchParams(filters)
  if (year && month) params.set('month', month)
  const profile = username ? '/' + encodeURIComponent(username) : ''
  return `/${tab}/${year || 'all'}${profile}${params.size ? '?' + params : ''}`
}

export function channelPath(channel, year, month) {
  return dashboardPath('activity', year, month, {
    channel: channel.channel_key || channel.channel_name,
    name: channel.channel_name
  })
}

export function profilePath(username, year, month) {
  return dashboardPath('users', year, month, {}, username)
}

export function popularPostsPath(username, year, month) {
  return dashboardPath('popular', year, month, { user: username })
}
