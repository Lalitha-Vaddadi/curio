import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Bell, ChevronRight, FolderOpen, UserCheck, UserPlus, Users } from 'lucide-react'
import { EmptyState, ErrorState, SkeletonCard } from '../components/common/States'
import { useAuth } from '../context/AuthContext'
import { apiRequest } from '../lib/api'
import { getLessonPalette } from '../lib/visuals'
import type { Collection, UserSummary } from '../types/api'

export function CommunityPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [segment, setSegment] = useState<'creators' | 'collections'>('creators')
  const [filterTab, setFilterTab] = useState<'all' | 'following'>('all')
  const [creators, setCreators] = useState<UserSummary[]>([])
  const [publicCollections, setPublicCollections] = useState<Collection[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const loadCommunity = async () => {
    setLoading(true)
    setError(null)
    try {
      const [cList, colList] = await Promise.all([
        apiRequest<UserSummary[]>('/creators'),
        apiRequest<Collection[]>('/creators/public-collections'),
      ])
      setCreators(cList)
      setPublicCollections(colList)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to load community')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadCommunity()
  }, [user?.id])

  const handleToggleFollow = async (creatorId: string) => {
    if (!user) {
      navigate('/profile')
      return
    }
    const res = await apiRequest<{ user_id: string; following: boolean; follower_count: number }>(
      `/users/${creatorId}/follow`,
      { method: 'POST' }
    )
    setCreators((prev) =>
      prev.map((c) =>
        c.id === creatorId ? { ...c, is_following: res.following, follower_count: res.follower_count } : c
      )
    )
  }

  const followingCount = creators.filter((c) => c.is_following).length
  const visibleCreators = filterTab === 'following' ? creators.filter((c) => c.is_following) : creators
  const spotlight = creators[0]

  return (
    <div className="space-y-6 pt-1">
      <header className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => navigate('/profile')}
          className="h-11 w-11 overflow-hidden rounded-full border-[1.5px] border-[#D6CFC0] dark:border-[#2F323C]"
        >
          <img
            src={user?.avatar_url || 'https://api.dicebear.com/9.x/initials/svg?seed=LF'}
            alt="Profile"
            className="h-full w-full object-cover"
          />
        </button>

        {/* Segmented Tab Toggle */}
        <div className="pill-muted flex rounded-full p-1">
          <button
            type="button"
            onClick={() => setSegment('creators')}
            className={`rounded-full px-4 py-1.5 text-sm font-bold transition ${
              segment === 'creators'
                ? 'bg-[#CAD8B8] text-[#181A17] shadow-sm'
                : 'opacity-70'
            }`}
          >
            Creators
          </button>
          <button
            type="button"
            onClick={() => setSegment('collections')}
            className={`rounded-full px-4 py-1.5 text-sm font-bold transition ${
              segment === 'collections'
                ? 'bg-[#CAD8B8] text-[#181A17] shadow-sm'
                : 'opacity-70'
            }`}
          >
            Collections
          </button>
        </div>

        <button type="button" onClick={() => navigate('/profile')} aria-label="Notifications" className="icon-btn h-11 w-11">
          <Bell className="h-5 w-5" />
        </button>
      </header>

      {loading ? (
        <div className="space-y-4">
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={() => void loadCommunity()} />
      ) : segment === 'creators' ? (
        <>
          {/* Featured Hero Creator Card */}
          {spotlight && (
            <div
              onClick={() => navigate(`/creators/${spotlight.username}`)}
              className="relative cursor-pointer overflow-hidden rounded-[26px] border border-[#2C302C] bg-[#1E211E] p-5 text-[#F3F1EB] shadow-md transition hover:border-[#4A5446]"
            >
              <div className="flex items-center justify-between">
                <div className="flex -space-x-2">
                  {creators.slice(0, 3).map((c) => (
                    <img
                      key={c.id}
                      src={c.avatar_url}
                      alt={c.display_name}
                      className="h-9 w-9 rounded-full border-2 border-[#CAD8B8]"
                    />
                  ))}
                </div>
                <span className="rounded-full bg-[#CAD8B8] px-3.5 py-1 font-mono text-xs font-extrabold text-[#181A17]">
                  Featured
                </span>
              </div>

              <div className="mt-8">
                <h2 className="text-[26px] font-extrabold leading-tight">{spotlight.display_name}</h2>
                <p className="mt-1 text-sm text-[#C8C5BC]">
                  {spotlight.expertise_areas.slice(0, 2).join(' • ')}
                </p>
              </div>

              <div className="mt-5 flex items-center justify-between font-mono text-xs font-bold text-[#C8C5BC]">
                <span>{spotlight.follower_count} followers</span>
                <span className="inline-flex items-center gap-1 text-[#CAD8B8]">
                  Open <ChevronRight className="h-4 w-4" />
                </span>
              </div>
            </div>
          )}

          {/* Superscript Count Tabs */}
          <div className="flex items-center gap-5 border-b border-[#D6CFC0] pb-2.5 dark:border-[#2F323C]">
            <button
              type="button"
              onClick={() => setFilterTab('all')}
              className={`text-base font-bold ${filterTab === 'all' ? '' : 'opacity-45'}`}
            >
              All <sup className="font-mono text-xs">{creators.length}</sup>
            </button>
            <button
              type="button"
              onClick={() => setFilterTab('following')}
              className={`text-base font-bold ${filterTab === 'following' ? '' : 'opacity-45'}`}
            >
              Following <sup className="font-mono text-xs">{followingCount}</sup>
            </button>
          </div>

          {visibleCreators.length === 0 ? (
            <EmptyState
              icon={<Users className="h-6 w-6" />}
              title="Not following anyone yet"
              description="Tap Follow on an educator below."
            />
          ) : (
            <div className="space-y-3">
              {visibleCreators.map((cr, idx) => {
                const pal = getLessonPalette(idx % 2 === 0 ? 'animated' : 'short_video')
                return (
                  <div
                    key={cr.id}
                    className="glass-card flex items-center gap-3.5 rounded-[22px] p-3.5"
                  >
                    <button
                      type="button"
                      onClick={() => navigate(`/creators/${cr.username}`)}
                      className={`flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br ${pal.cardBg}`}
                    >
                      <img src={cr.avatar_url} alt={cr.display_name} className="h-14 w-14 rounded-full border-2 border-white/75" />
                    </button>

                    <div
                      onClick={() => navigate(`/creators/${cr.username}`)}
                      className="min-w-0 flex-1 cursor-pointer"
                    >
                      <h3 className="truncate text-lg font-bold">{cr.display_name}</h3>
                      <p className="text-muted truncate text-sm">
                        {cr.expertise_areas[0] || `@${cr.username}`} • {cr.follower_count}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => void handleToggleFollow(cr.id)}
                      aria-label={cr.is_following ? 'Unfollow' : 'Follow'}
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${
                        cr.is_following ? 'pill-muted' : 'btn-highlighter'
                      }`}
                    >
                      {cr.is_following ? <UserCheck className="h-5 w-5" /> : <UserPlus className="h-5 w-5" />}
                    </button>
                  </div>
                )
              })}
            </div>
          )}
        </>
      ) : (
        <div className="space-y-3">
          {publicCollections.length === 0 ? (
            <EmptyState
              icon={<FolderOpen className="h-6 w-6" />}
              title="No public collections"
              description="Share a folder publicly in Library."
            />
          ) : (
            publicCollections.map((col) => (
              <button
                key={col.id}
                type="button"
                onClick={() => navigate(`/creators/${col.owner_username}`)}
                className="glass-card flex w-full items-center justify-between rounded-[22px] p-4 text-left"
              >
                <div>
                  <h3 className="text-lg font-bold">{col.name}</h3>
                  <p className="text-muted text-sm">
                    {col.owner_display_name} • {col.item_count} items
                  </p>
                </div>
                <ChevronRight className="h-5 w-5 opacity-50" />
              </button>
            ))
          )}
        </div>
      )}
    </div>
  )
}
