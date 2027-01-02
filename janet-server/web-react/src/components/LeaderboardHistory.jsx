import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useApi } from '../hooks/useApi'
import { dashboardPath } from '../links'
import { standings } from '../standings'
import Avatar from './Avatar'
import './LeaderboardHistory.css'

const endpoint = year => year ? `/api/leaderboard/${year}?limit=100` : null

function YearStandings({ year, previousYear, playing, advance, pause }) {
  const current = useApi(endpoint(year))
  const previous = useApi(endpoint(previousYear))
  const loading = current.loading || previous.loading
  const failed = current.error || previous.error

  useEffect(() => {
    if (!playing || loading) return
    if (failed) {
      pause()
      return
    }
    const timer = setTimeout(advance, 2500)
    return () => clearTimeout(timer)
  }, [playing, loading, failed, advance, pause])

  if (loading) return <p role="status">Loading standings…</p>
  if (failed) return (
    <p role="alert">
      Couldn’t load standings for {current.error ? year : previousYear}.{' '}
      <button onClick={current.error ? current.refetch : previous.refetch}>Retry</button>
    </p>
  )

  const rows = standings(current.data?.users ?? [], previous.data?.users)
  if (!rows.length) return <p>No standings for {year} yet.</p>
  const max = Math.max(1, rows[0].total_points)
  return (
    <>
      <p>Annual points · Top {rows.length}{previousYear && ` · Rank change since ${previousYear}`}</p>
      <ol>
        {rows.map(({ username, display_name, real_name, avatar_url, rank, total_points, change }) => {
          const name = display_name || real_name || username
          const direction = change > 0 ? 'up' : change < 0 ? 'down' : 'same'
          return (
            <li key={username}>
              <Link to={dashboardPath('users', year, 0, {}, username)} title={name}>
                <strong>#{rank}</strong>
                <Avatar src={avatar_url} name={name} />
                <span className="history-name">{name}</span>
                <strong>{Number(total_points).toLocaleString()}</strong>
                {previousYear && (
                  <span className={direction} aria-label={change == null ? 'No prior rank available' :
                    change === 0 ? 'Unchanged' : `${direction} ${Math.abs(change)} places`}>
                    {change == null ? '—' : change === 0 ? '=' : `${change > 0 ? '▲' : '▼'} ${Math.abs(change)}`}
                  </span>
                )}
                <span className="history-bar" style={{ width: Math.max(0, total_points / max * 100) + '%' }} />
              </Link>
            </li>
          )
        })}
      </ol>
      {previousYear && <small>— No prior rank available · = Unchanged</small>}
    </>
  )
}

export default function LeaderboardHistory({ years }) {
  const timeline = [...years].sort((a, b) => a - b)
  const last = timeline.length - 1
  const [open, setOpen] = useState(false)
  const [index, setIndex] = useState(last)
  const [playing, setPlaying] = useState(false)
  const year = timeline[index]

  function select(i) {
    setPlaying(false)
    setIndex(i)
  }

  return (
    <details className="history" onToggle={event => {
      setOpen(event.currentTarget.open)
      setPlaying(false)
    }}>
      <summary>Leaderboard replay · {timeline[0]}–{timeline[last]}</summary>
      {open && <>
        <div className="history-controls">
          <b aria-live="polite">{year}{year === new Date().getFullYear() && ' YTD'}</b>
          <button onClick={() => {
            if (index === last) setIndex(0)
            setPlaying(!playing)
          }}>{playing ? 'Ⅱ Pause' : '▶ Play'}</button>
          <button aria-label="Previous year" disabled={!index} onClick={() => select(index - 1)}>‹</button>
          <input type="range" aria-label="Replay year" aria-valuetext={String(year)}
            min={0} max={last} value={index} onChange={event => select(Number(event.target.value))} />
          <button aria-label="Next year" disabled={index === last} onClick={() => select(index + 1)}>›</button>
        </div>
        <YearStandings key={year} year={year} previousYear={timeline[index - 1]}
          playing={playing} pause={() => setPlaying(false)} advance={() => {
            setIndex(index + 1)
            if (index + 1 === last) setPlaying(false)
          }} />
      </>}
    </details>
  )
}
