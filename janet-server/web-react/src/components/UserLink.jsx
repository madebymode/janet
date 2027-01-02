import { Link } from 'react-router-dom'
import { profilePath } from '../links'
import Avatar from './Avatar'

export default function UserLink({ username, year, month, avatar, size, children }) {
  if (!username) return avatar ? <Avatar src={avatar} size={size} /> : null
  return (
    <Link className="user-link" to={profilePath(username, year, month)} title={`View @${username}’s details`}>
      {size && <Avatar src={avatar} name={username} size={size} />}
      {children || `@${username}`}
    </Link>
  )
}
