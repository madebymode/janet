import { useState } from 'react'

// The adjacent label already names this person.
export default function Avatar({ src, name, size = 28 }) {
  const [failed, setFailed] = useState(null)
  const style = {
    width: size, height: size, borderRadius: '50%', flexShrink: 0,
    verticalAlign: 'middle', pointerEvents: 'none'
  }
  if (src && failed !== src) {
    return <img src={src} alt="" loading="lazy" decoding="async"
      style={{ ...style, objectFit: 'cover' }} onError={() => setFailed(src)} />
  }
  return (
    <span aria-hidden="true" style={{
      ...style, display: 'inline-grid', placeItems: 'center',
      background: '#574a9c', color: 'white', fontWeight: 600, fontSize: size * 0.46
    }}>
      {name?.replace(/^@/, '').charAt(0).toUpperCase() || '?'}
    </span>
  )
}
