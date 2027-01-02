import UserLink from '../components/UserLink'
import { Link } from 'react-router-dom'
import { channelPath, popularPostsPath } from '../links'
import Avatar from '../components/Avatar'
import React from 'react'
import { useApi } from '../hooks/useApi'
import StatCard from '../components/StatCard'
import LineChart from '../components/charts/LineChart'

function UsersPage({ selectedYear, selectedMonth = 0, selectedUser, onUserChange, onYearChange }) {
  const monthParam = selectedMonth > 0 ? `&month=${selectedMonth}` : ''

  const userKey = encodeURIComponent(selectedUser)

  // Use the same period and eligible users as the leaderboard.
  const { data: leaderboard, loading: usersLoading, error: usersError } = useApi(
    selectedYear === 0 && !selectedMonth
      ? '/api/leaderboard?limit=100'
      : `/api/leaderboard/${selectedYear}?limit=100${monthParam}`
  )

  // Get user-specific data by year (if year is selected) or all-time data
  const { data: userData, loading: userLoading } = useApi(
    selectedUser
      ? selectedYear === 0
        ? `/api/user/${userKey}`
        : `/api/user/${userKey}/${selectedYear}`
      : null
  )

  // Get user-specific points over time data
  const { data: userPointsOverTime, loading: monthlyLoading } = useApi(
    selectedUser
      ? selectedYear === 0
        ? `/api/user/${userKey}/points-over-time/all`
        : `/api/user/${userKey}/${selectedYear}/points-over-time`
      : null
  )

  // Top channels for selected user
  const channelsUrl = selectedUser
    ? selectedYear === 0 && !selectedMonth
      ? `/api/user/${userKey}/channels?limit=8`
      : `/api/user/${userKey}/channels?limit=8&year=${selectedYear}${monthParam}`
    : null
  const { data: userChannels, loading: channelsLoading } = useApi(channelsUrl)

  // Colluders involving selected user
  const colludersUrl = selectedUser
    ? selectedYear === 0 && !selectedMonth
      ? `/api/user/${userKey}/colluders?limit=5`
      : `/api/user/${userKey}/colluders?limit=5&year=${selectedYear}${monthParam}`
    : null
  const { data: userColluders, loading: userColludersLoading } = useApi(colludersUrl)

  const getYearLabel = () => {
    if (selectedMonth > 0) {
      const monthName = new Date(selectedYear, selectedMonth - 1).toLocaleString('en-US', { month: 'long' })
      return `${monthName} ${selectedYear}`
    }
    if (selectedYear === 0) return 'All Time'
    if (selectedYear === new Date().getFullYear()) return 'This Year'
    return selectedYear.toString()
  }

  return (
    <div className="users-page">
      {/* Page Header */}
      <div style={{
        background: 'linear-gradient(135deg, #f8f9ff 0%, #e8f0ff 100%)',
        borderRadius: '16px',
        padding: '2rem',
        marginBottom: '2rem',
        border: '1px solid #e1e8f7'
      }}>
        <h1 style={{
          fontSize: '2rem',
          margin: '0 0 0.5rem 0',
          color: '#2c3e50',
          fontWeight: '700',
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem'
        }}>
          <span style={{ fontSize: '2.5rem' }}>👥</span>
          User Statistics - {getYearLabel()}
        </h1>
        <p style={{
          fontSize: '1rem',
          color: '#666',
          margin: 0
        }}>
          Explore individual user performance, trends, and karma journey over time.
        </p>
      </div>

      {/* User Selection */}
      <div className="card" style={{
        background: 'white',
        borderRadius: '12px',
        padding: '1.5rem',
        boxShadow: '0 4px 20px rgba(0,0,0,0.08)',
        border: '1px solid #f0f0f0',
        marginBottom: '2rem'
      }}>
        <h3 style={{
          margin: '0 0 1rem 0',
          fontSize: '1.2rem',
          fontWeight: '600',
          color: '#2c3e50',
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem'
        }}>
          <span>🔍</span>
          Select User
        </h3>
        
        <div style={{
          display: 'flex',
          gap: '1rem',
          alignItems: 'center',
          flexWrap: 'wrap'
        }}>
          <div style={{ flex: 1, minWidth: '200px' }}>
            <select
              value={selectedUser}
              onChange={(e) => onUserChange(e.target.value)}
              style={{
                width: '100%',
                padding: '0.75rem',
                border: '2px solid #e9ecef',
                borderRadius: '8px',
                fontSize: '1rem',
                backgroundColor: 'white',
                color: '#495057',
                fontWeight: '500'
              }}
            >
              <option value="">Choose a user...</option>
              {selectedUser && !leaderboard?.users?.some(user => user.username === selectedUser) && (
                <option value={selectedUser}>{selectedUser}</option>
              )}
              {leaderboard?.users?.map(user => (
                <option key={user.username} value={user.username}>
                  {user.username} ({(user.total_points || 0).toLocaleString()} points)
                </option>
              ))}
            </select>
          </div>
          
          {selectedUser && (
            <div style={{
              background: '#e8f5e8',
              color: '#155724',
              padding: '0.5rem 1rem',
              borderRadius: '20px',
              fontSize: '0.875rem',
              fontWeight: '500',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem'
            }}>
              <Avatar src={userData?.avatar_url} name={selectedUser} size={24} />
              Viewing: {selectedUser}
            </div>
          )}
          {selectedUser && (
            <Link className="popular-posts-link" to={popularPostsPath(selectedUser, selectedYear, selectedMonth)}>
              🔥 Show popular posts by @{selectedUser}
            </Link>
          )}
        </div>
      </div>

      {selectedUser ? (
        <>
          {/* User Stats Cards */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
            gap: '1.5rem',
            marginBottom: '2rem'
          }}>
            <StatCard
              icon="⭐"
              title="Total Points"
              value={userData?.total_points || userData?.points || 0}
              loading={userLoading}
              subtitle={`${getYearLabel()} performance`}
              color="#e74c3c"
            />
            <StatCard
              icon="🎁"
              title="Points Given"
              value={userData?.points_given || 0}
              loading={userLoading}
              subtitle="Generosity score"
              color="#f39c12"
            />
            <StatCard
              icon="📥"
              title="Points Received"
              value={userData?.points_received || 0}
              loading={userLoading}
              subtitle="Recognition earned"
              color="#27ae60"
            />
            <StatCard
              icon="🏆"
              title="Current Rank"
              value={userData?.rank ? `#${userData.rank}` : 'N/A'}
              loading={userLoading}
              isStatus={true}
              subtitle="Leaderboard position"
              color="#9b59b6"
            />
          </div>

          {/* User Points Over Time Chart */}
          <div className="card" style={{
            background: 'white',
            borderRadius: '12px',
            padding: '1.5rem',
            boxShadow: '0 4px 20px rgba(0,0,0,0.08)',
            border: '1px solid #f0f0f0',
            marginBottom: '2rem'
          }}>
            <h3 style={{
              margin: '0 0 1rem 0',
              fontSize: '1.2rem',
              fontWeight: '600',
              color: '#2c3e50',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem'
            }}>
              <span>📈</span>
              Points Over Time - {selectedUser} ({getYearLabel()})
            </h3>
            
            {monthlyLoading ? (
              <div style={{ 
                height: '300px', 
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'center',
                color: '#999'
              }}>
                Loading chart...
              </div>
            ) : userPointsOverTime && userPointsOverTime.length > 0 ? (
              <LineChart 
                data={userPointsOverTime} 
                xKey={selectedYear === 0 ? "year" : "month"} 
                yKey="totalPoints"
              />
            ) : (
              <div style={{
                height: '200px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#666',
                textAlign: 'center',
                background: '#f8f9fa',
                borderRadius: '8px',
                padding: '2rem'
              }}>
                <div style={{ fontSize: '2rem', marginBottom: '1rem' }}>📊</div>
                <div style={{ fontSize: '1.1rem', fontWeight: '600', marginBottom: '0.5rem' }}>
                  No data for {getYearLabel()}
                </div>
                <div style={{ fontSize: '0.9rem', lineHeight: 1.5 }}>
                  {selectedUser} had no karma activity {selectedYear === 0 ? 'in any year' : `in ${selectedYear}`}.<br/>
                  Try selecting a different {selectedYear === 0 ? 'user' : 'year or user'}.
                </div>
              </div>
            )}
          </div>

          {/* Most Active Channels */}
          <div className="card" style={{
            background: 'linear-gradient(135deg, #f0fff4 0%, #e8f5e9 100%)',
            borderRadius: '12px',
            padding: '1.5rem',
            boxShadow: '0 4px 20px rgba(0,0,0,0.08)',
            border: '1px solid #a5d6a7',
            marginBottom: '2rem'
          }}>
            <h3 style={{
              margin: '0 0 0.4rem 0',
              fontSize: '1.2rem',
              fontWeight: '600',
              color: '#1b5e20',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem'
            }}>
              <span>📣</span>
              Most Active Channels — {selectedUser}
            </h3>
            <p style={{ margin: '0 0 1rem 0', fontSize: '0.85rem', color: '#388e3c' }}>
              Channels where {selectedUser} gives and receives karma most frequently.
            </p>
            {channelsLoading ? (
              <div style={{ color: '#388e3c', fontSize: '0.95rem' }}>Loading channels...</div>
            ) : userChannels?.channels?.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {userChannels.channels.map((ch, i) => {
                  const maxCount = userChannels.channels[0]?.transaction_count || 1
                  const pct = Math.round((ch.transaction_count / maxCount) * 100)
                  const medals = ['🥇', '🥈', '🥉']
                  return (
                    <Link className="overview-link" to={channelPath(ch, selectedYear, selectedMonth)} key={ch.channel_key || ch.channel_name} style={{
                      background: 'white',
                      borderRadius: '10px',
                      padding: '0.6rem 1rem',
                      border: '1px solid #c8e6c9',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.75rem', flexWrap: 'wrap'
                    }}>
                      <span style={{ fontSize: '1rem', flexShrink: 0 }}>{medals[i] || `#${i + 1}`}</span>
                      <span style={{ fontWeight: '700', color: '#1b5e20', fontSize: '0.95rem', minWidth: '100px' }}>#{ch.channel_name}</span>
                      <div style={{ flex: 1, background: '#e8f5e9', borderRadius: '4px', height: '8px', overflow: 'hidden' }}>
                        <div style={{ width: `${pct}%`, background: 'linear-gradient(90deg, #43a047, #66bb6a)', height: '100%', borderRadius: '4px' }} />
                      </div>
                      <span style={{ fontSize: '0.85rem', color: '#388e3c', fontWeight: '600', flexShrink: 0 }}>{ch.transaction_count.toLocaleString()} txns</span>
                      <span style={{ fontSize: '0.8rem', color: '#81c784', flexShrink: 0 }}>{ch.total_points.toLocaleString()} pts</span>
                    </Link>
                  )
                })}
              </div>
            ) : (
              <div style={{ color: '#388e3c', fontSize: '0.9rem' }}>No channel activity for this period. {selectedYear !== 0 && <Link to={`/users/all/${encodeURIComponent(selectedUser)}`}>View all time</Link>}</div>
            )}
          </div>

          {/* Colluder Pairs */}
          {(userColludersLoading || userColluders?.colluders?.length > 0) && (
            <div style={{
              background: 'linear-gradient(135deg, #f0f4ff 0%, #e8eeff 100%)',
              borderRadius: '12px',
              padding: '1.5rem',
              border: '1px solid #c5d0f5',
              marginBottom: '2rem'
            }}>
              <h3 style={{
                margin: '0 0 0.4rem 0',
                fontSize: '1.2rem',
                fontWeight: '600',
                color: '#1a237e',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem'
              }}>
                <span>🤝</span>
                Karma Colluders — {selectedUser}
              </h3>
              <p style={{ margin: '0 0 1rem 0', fontSize: '0.85rem', color: '#3949ab' }}>
                Mutual karma exchange pairs involving {selectedUser}, with top channels.
              </p>
              {userColludersLoading ? (
                <div style={{ color: '#3949ab', fontSize: '0.95rem' }}>Loading colluders...</div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                  {userColluders.colluders.map((c, i) => {
                    const name1 = c.user1_display_name || `@${c.user1}`
                    const name2 = c.user2_display_name || `@${c.user2}`
                    const medals = ['🥇', '🥈', '🥉']
                    return (
                      <div key={`${c.user1}-${c.user2}`} style={{
                        background: 'white',
                        borderRadius: '10px',
                        padding: '0.75rem 1rem',
                        border: '1px solid #dde3f7',
                        boxShadow: '0 1px 4px rgba(0,0,0,0.04)'
                      }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap', marginBottom: c.top_channels?.length > 0 ? '0.5rem' : 0 }}>
                          <span style={{ fontSize: '1.1rem', flexShrink: 0 }}>{medals[i] || `#${i + 1}`}</span>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flex: 1, flexWrap: 'wrap', minWidth: 0 }}>
                            <UserLink username={c.user1} year={selectedYear} month={selectedMonth} avatar={c.user1_avatar} size={22}>{name1}</UserLink>
                            <span style={{ color: '#667eea', fontWeight: '600', fontSize: '0.82rem' }}>{c.user1_to_user2.toLocaleString()} pts</span>
                            <span style={{ color: '#999', fontSize: '0.85rem' }}>⇄</span>
                            <span style={{ color: '#667eea', fontWeight: '600', fontSize: '0.82rem' }}>{c.user2_to_user1.toLocaleString()} pts</span>
                            <UserLink username={c.user2} year={selectedYear} month={selectedMonth} avatar={c.user2_avatar} size={22}>{name2}</UserLink>
                          </div>
                          <div style={{
                            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                            color: 'white',
                            padding: '0.2rem 0.65rem',
                            borderRadius: '12px',
                            fontSize: '0.78rem',
                            fontWeight: '700',
                            flexShrink: 0
                          }}>
                            {c.total_exchange.toLocaleString()} total
                          </div>
                        </div>
                        {c.top_channels?.length > 0 && (
                          <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', paddingLeft: '2rem' }}>
                            <span style={{ fontSize: '0.76rem', color: '#666', alignSelf: 'center' }}>mainly in:</span>
                            {c.top_channels.map(ch => (
                              <span key={ch.channel_name} style={{
                                background: '#eef0ff',
                                color: '#3949ab',
                                padding: '0.12rem 0.55rem',
                                borderRadius: '10px',
                                fontSize: '0.76rem',
                                fontWeight: '600'
                              }}>
                                #{ch.channel_name} <span style={{ opacity: 0.7 }}>({ch.count})</span>
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          )}

          {/* User Details Card */}
          <div className="card" style={{
            background: 'white',
            borderRadius: '12px',
            padding: '1.5rem',
            boxShadow: '0 4px 20px rgba(0,0,0,0.08)',
            border: '1px solid #f0f0f0'
          }}>
            <h3 style={{
              margin: '0 0 1rem 0',
              fontSize: '1.2rem',
              fontWeight: '600',
              color: '#2c3e50',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem'
            }}>
              <span>📊</span>
              Detailed Statistics
            </h3>
            
            {userLoading ? (
              <div style={{ padding: '2rem', textAlign: 'center', color: '#999' }}>
                Loading user details...
              </div>
            ) : userData ? (
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                gap: '1rem'
              }}>
                {[
                  { label: 'Total Points', value: (userData.total_points || userData.points || 0).toLocaleString(), icon: '⭐' },
                  { label: 'Points Given', value: (userData.points_given || 0).toLocaleString(), icon: '🎁' },
                  { label: 'Points Received', value: (userData.points_received || 0).toLocaleString(), icon: '📥' },
                  { label: 'Transactions Given', value: (userData.transactions_given || 0).toLocaleString(), icon: '📤' },
                  { label: 'Transactions Received', value: (userData.transactions_received || 0).toLocaleString(), icon: '📨' },
                  { label: 'Emoji Reactions Given', value: (userData.emoji_reactions_given || 0).toLocaleString(), icon: '😊' },
                  { label: 'Emoji Reactions Received', value: (userData.emoji_reactions_received || 0).toLocaleString(), icon: '🎭' },
                  { label: 'Current Rank', value: userData.rank ? `#${userData.rank}` : 'N/A', icon: '🏆' }
                ].map((stat, index) => (
                  <div
                    key={index}
                    style={{
                      padding: '1rem',
                      background: '#f8f9fa',
                      borderRadius: '8px',
                      textAlign: 'center'
                    }}
                  >
                    <div style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}>
                      {stat.icon}
                    </div>
                    <div style={{
                      fontSize: '0.875rem',
                      color: '#666',
                      marginBottom: '0.25rem'
                    }}>
                      {stat.label}
                    </div>
                    <div style={{
                      fontSize: '1.1rem',
                      fontWeight: '600',
                      color: '#2c3e50'
                    }}>
                      {stat.value}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ padding: '2rem', textAlign: 'center', color: '#999' }}>
                No data available for {selectedUser}
              </div>
            )}
          </div>
        </>
      ) : (
        <div className="card" style={{
          background: 'white',
          borderRadius: '12px',
          padding: '3rem',
          boxShadow: '0 4px 20px rgba(0,0,0,0.08)',
          border: '1px solid #f0f0f0',
          textAlign: 'center'
        }}>
          <h3>Browse users · {getYearLabel()}</h3>
          {usersLoading ? <p>Loading users…</p> : usersError ? <p role="alert">Couldn’t load users.</p>
            : !leaderboard?.users?.length ? <p>No users for this period.</p> : (
              <ul className="user-directory">
                {leaderboard.users.map(user => (
                  <li key={user.username}>
                    <UserLink username={user.username} year={selectedYear} month={selectedMonth} avatar={user.avatar_url} size={32}>
                      {user.display_name || user.real_name || `@${user.username}`}
                    </UserLink>
                    <Link to={popularPostsPath(user.username, selectedYear, selectedMonth)}
                      aria-label={`Popular posts by @${user.username}`}>Popular posts</Link>
                  </li>
                ))}
              </ul>
            )}
        </div>
      )}
    </div>
  )
}

export default UsersPage