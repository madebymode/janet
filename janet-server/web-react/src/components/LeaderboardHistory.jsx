import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useApi } from '../hooks/useApi'
import { dashboardPath } from '../links'
import { replayFrames } from '../standings'
import Avatar from './Avatar'
import './LeaderboardHistory.css'

// Load once on expansion through the dashboard cache, never during playback.
function LoadYear({ year, setResults }) {
  const { data, error, refetch } = useApi(`/api/leaderboard/${year}?limit=100`)
  useEffect(() => {
    if (data) setResults(results => ({ ...results, [year]: data.users ?? [] }))
  }, [data, year, setResults])

  return error && <p role="alert">
    Couldn’t load standings for {year}. <button onClick={refetch}>Retry</button>
  </p>
}

function YearStandings({ year, previousYear, frame }) {
  const { rows, count, slots, peak } = frame
  return (
    <>
      <p>Annual points · {count ? `Top ${count}` : 'No standings yet'} · {previousYear ? `Change since ${previousYear}` : 'First year'}</p>
      <ol style={{ '--slots': slots }}>
        {rows.map(({ username, display_name, real_name, avatar_url, rank, total_points, change, position }) => {
          const hidden = position >= count
          const name = display_name || real_name || username
          const direction = change > 0 ? 'up' : change < 0 ? 'down' : 'same'
          return (
            <li key={username} className={position === 0 ? 'leader' : undefined} inert={hidden} aria-hidden={hidden}
              style={{ '--position': position }}>
              <Link to={dashboardPath('users', year, 0, {}, username)} title={name}>
                <strong>#{rank}</strong>
                <Avatar src={avatar_url} name={name} />
                <span className="history-name">{name}</span>
                <strong>{Number(total_points).toLocaleString()}</strong>
                <span className={direction} style={{ visibility: previousYear ? undefined : 'hidden' }}
                  aria-label={change == null ? 'No prior rank available' :
                    change === 0 ? 'Unchanged' : `${direction} ${Math.abs(change)} places`}>
                  {change == null ? '—' : change === 0 ? '=' : `${change > 0 ? '▲' : '▼'} ${Math.abs(change)}`}
                </span>
                <span className="history-bar" style={{ transform: `scaleX(${Math.max(0, total_points / peak)})` }} />
              </Link>
            </li>
          )
        })}
      </ol>
      <small>— No prior rank available · = Unchanged</small>
    </>
  )
}

function Replay({ timeline }) {
  const last = timeline.length - 1
  const [results, setResults] = useState({})
  const frames = useMemo(() => timeline.every(year => results[year])
    ? replayFrames(timeline, results) : null, [timeline, results])
  const [index, setIndex] = useState(last)
  const [playing, setPlaying] = useState(false)
  const year = timeline[index]

  function select(i) {
    setPlaying(false)
    setIndex(i)
  }

  useEffect(() => {
    if (!playing) return
    const timer = setTimeout(() => {
      setIndex(index + 1)
      if (index + 1 === last) setPlaying(false)
    }, 2500)
    return () => clearTimeout(timer)
  }, [playing, index, last])

  if (!frames) return (
    <>
      <p role="status">Preparing replay · {Object.keys(results).length} of {timeline.length} years</p>
      {timeline.map(year => <LoadYear key={year} year={year} setResults={setResults} />)}
    </>
  )

  return (
    <>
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
      <YearStandings year={year} previousYear={timeline[index - 1]} frame={frames[index]} />
    </>
  )
}

export default function LeaderboardHistory({ years }) {
  const timeline = useMemo(() => [...years].sort((a, b) => a - b), [years])
  const [open, setOpen] = useState(false)

  return (
    <details className="history" onToggle={event => setOpen(event.currentTarget.open)}>
      <summary>Leaderboard replay · {timeline[0]}–{timeline.at(-1)}</summary>
      {open && <Replay timeline={timeline} />}
    </details>
  )
}
