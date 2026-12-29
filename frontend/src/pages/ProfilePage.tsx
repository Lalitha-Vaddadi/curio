import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  Award,
  BarChart3,
  CheckCircle2,
  Eye,
  Heart,
  LogOut,
  MailCheck,
  Moon,
  Plus,
  Sparkles,
  Sun,
  Trash2,
  X,
} from 'lucide-react'
import { SkeletonCard } from '../components/common/States'
import { CommentsSheet } from '../components/discover/CommentsSheet'
import { CreatePostModal } from '../components/discover/CreatePostModal'
import { LessonDetailModal } from '../components/discover/LessonDetailModal'
import { ReelPlayerOverlay } from '../components/discover/ReelPlayerOverlay'
import { ReelVideoCanvas } from '../components/discover/ReelVideoCanvas'
import { SaveSheet } from '../components/library/SaveSheet'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'
import { useTutor } from '../context/TutorContext'
import { apiRequest } from '../lib/api'
import { formatCompactCount } from '../lib/visuals'
import type {
  Category,
  ConceptSummary,
  CreatorProfileResponse,
  LessonCard,
  ProfileStatsResponse,
  UserProfile,
} from '../types/api'

export function ProfilePage() {
  const { user, emailDeliveryConfigured, devVerificationCode, verifyEmail, resendVerification, logout, setUser, refreshUser } = useAuth()
  const { dark, toggleDark } = useTheme()
  const { openTutor } = useTutor()
  const navigate = useNavigate()

  const [categories, setCategories] = useState<Category[]>([])
  const [stats, setStats] = useState<ProfileStatsResponse | null>(null)
  const [creations, setCreations] = useState<LessonCard[]>([])
  const [loadingProfile, setLoadingProfile] = useState(false)

  const [showEditSheet, setShowEditSheet] = useState(false)
  const [showStatsSheet, setShowStatsSheet] = useState(false)
  const [createOpen, setCreateOpen] = useState(false)

  const [editDisplayName, setEditDisplayName] = useState('')
  const [editBio, setEditBio] = useState('')
  const [difficulty, setDifficulty] = useState<'beginner' | 'intermediate' | 'advanced'>('intermediate')
  const [selectedInterests, setSelectedInterests] = useState<string[]>([])
  const [saveMessage, setSaveMessage] = useState<string | null>(null)

  const [verificationCode, setVerificationCode] = useState('')
  const [verifyMsg, setVerifyMsg] = useState<string | null>(null)
  const [verifyErr, setVerifyErr] = useState<string | null>(null)

  const [reelOpenLessonId, setReelOpenLessonId] = useState<string | null>(null)
  const [detailLesson, setDetailLesson] = useState<LessonCard | null>(null)
  const [commentsLesson, setCommentsLesson] = useState<LessonCard | null>(null)
  const [saveTarget, setSaveTarget] = useState<{ lesson: LessonCard | null; concept?: ConceptSummary | null } | null>(null)
  const [confirmDeleteLesson, setConfirmDeleteLesson] = useState<LessonCard | null>(null)
  const [deletingLesson, setDeletingLesson] = useState(false)

  useEffect(() => {
    apiRequest<Category[]>('/discover/categories').then(setCategories).catch(() => {})
  }, [])

  const loadUserExtras = async () => {
    if (!user) return
    setLoadingProfile(true)
    try {
      const [s, prof] = await Promise.all([
        apiRequest<ProfileStatsResponse>('/users/me/stats'),
        apiRequest<CreatorProfileResponse>(`/users/${user.username}`),
      ])
      setStats(s)
      setCreations(prof.lessons)
    } catch {
      // ignore
    } finally {
      setLoadingProfile(false)
    }
  }

  useEffect(() => {
    if (!user) return
    setEditDisplayName(user.display_name)
    setEditBio(user.bio)
    setDifficulty(user.difficulty_preference)
    setSelectedInterests(user.interest_category_ids || [])
    void loadUserExtras()
  }, [user?.id, user?.username])

  if (!user) return null

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaveMessage(null)
    await apiRequest<UserProfile>('/users/me', {
      method: 'PATCH',
      body: JSON.stringify({
        display_name: editDisplayName,
        bio: editBio,
        difficulty_preference: difficulty,
      }),
    })
    const updated = await apiRequest<UserProfile>('/users/me/interests', {
      method: 'PUT',
      body: JSON.stringify({ category_ids: selectedInterests }),
    })
    setUser(updated)
    setSaveMessage('Profile updated!')
    window.setTimeout(() => {
      setSaveMessage(null)
      setShowEditSheet(false)
    }, 600)
  }

  const handleVerifySubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setVerifyErr(null)
    setVerifyMsg(null)
    try {
      await verifyEmail(user.email, verificationCode.trim())
      setVerificationCode('')
      setVerifyMsg('Email verified!')
    } catch (err) {
      setVerifyErr(err instanceof Error ? err.message : 'Verification failed')
    }
  }

  const toggleInterest = (catId: string) => {
    setSelectedInterests((prev) =>
      prev.includes(catId) ? prev.filter((id) => id !== catId) : [...prev, catId]
    )
  }

  const updateLessonInCreations = (lessonId: string, updater: (l: LessonCard) => LessonCard) => {
    setCreations((prev) => prev.map((l) => (l.id === lessonId ? updater(l) : l)))
    setDetailLesson((curr) => (curr && curr.id === lessonId ? updater(curr) : curr))
  }

  const handleToggleLike = async (lessonId: string) => {
    const res = await apiRequest<{ liked: boolean; like_count: number }>(`/lessons/${lessonId}/react`, {
      method: 'POST',
    })
    updateLessonInCreations(lessonId, (l) => ({ ...l, is_liked: res.liked, like_count: res.like_count }))
  }

  const handleShare = async (lessonId: string) => {
    const res = await apiRequest<{ share_count: number }>(`/lessons/${lessonId}/share`, { method: 'POST' })
    updateLessonInCreations(lessonId, (l) => ({ ...l, share_count: res.share_count }))
  }

  const handleDeleteLesson = async (lessonId: string) => {
    await apiRequest(`/lessons/${lessonId}`, { method: 'DELETE' })
    setCreations((prev) => prev.filter((l) => l.id !== lessonId))
    setDetailLesson((curr) => (curr?.id === lessonId ? null : curr))
    setReelOpenLessonId((curr) => (curr === lessonId ? null : curr))
    void refreshUser()
  }

  const tagLabels = categories
    .filter((c) => selectedInterests.includes(c.id))
    .map((c) => `@${c.name.split(' ')[0].toLowerCase()}`)
  const displayTags = tagLabels.length > 0 ? tagLabels : ['@curious', '@learner']

  return (
    <div className="space-y-4 pt-1">
      <header className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => navigate('/')}
          aria-label="Back"
          className="icon-btn"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>

        <span className="flex items-center gap-1.5 font-mono text-sm font-bold">
          @{user.username}
          {user.email_verified && <CheckCircle2 className="h-4 w-4 text-[#15803D] dark:text-[#4ADE80]" />}
        </span>

        <button
          type="button"
          onClick={() => setShowEditSheet(true)}
          className="rounded-full bg-[#141413] px-4 py-1.5 text-xs font-extrabold text-[#FAF7F0] shadow dark:bg-[#F5F2EA] dark:text-[#141413]"
        >
          Edit Profile
        </button>
      </header>

      {!user.email_verified && (emailDeliveryConfigured || devVerificationCode) && (
        <form
          onSubmit={handleVerifySubmit}
          className="space-y-3 rounded-[22px] border-[1.5px] border-[#EA580C]/45 bg-[#EA580C]/10 p-4"
        >
          <div className="flex items-center gap-2 text-sm font-bold text-[#9A3412] dark:text-[#FDBA74]">
            <MailCheck className="h-4 w-4" />
            <span>Verify your email ({user.email})</span>
          </div>
          {devVerificationCode && (
            <p className="text-xs font-semibold text-[#15803D] dark:text-[#4ADE80]">
              Dev verification code: <span className="font-mono">{devVerificationCode}</span>
            </p>
          )}
          <div className="flex gap-2">
            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              required
              value={verificationCode}
              onChange={(e) => setVerificationCode(e.target.value)}
              placeholder="6-digit code"
              className="input-field w-36 py-2 font-mono text-sm"
            />
            <button
              type="submit"
              className="btn-highlighter rounded-xl px-4 py-2 text-xs font-extrabold"
            >
              Verify
            </button>
            <button
              type="button"
              onClick={() => {
                setVerifyErr(null)
                setVerifyMsg(null)
                void resendVerification(user.email)
                  .then((r) => {
                    if (r.emailSent) {
                      setVerifyMsg('Code sent! Check Inbox or Spam.')
                    } else if (r.devCode) {
                      setVerifyMsg('Dev code refreshed above.')
                    } else {
                      setVerifyErr(r.message || 'Email provider not configured.')
                    }
                  })
                  .catch((err) => {
                    setVerifyErr(err instanceof Error ? err.message : 'Failed to send code.')
                  })
              }}
              className="pill-muted rounded-xl px-3 py-2 text-xs font-bold"
            >
              Resend
            </button>
          </div>
          {verifyErr && <p className="text-xs text-[#DC2626] dark:text-[#F87171]">{verifyErr}</p>}
          {verifyMsg && <p className="text-xs text-[#15803D] dark:text-[#4ADE80]">{verifyMsg}</p>}
        </form>
      )}

      {/* Curated Editorial Profile Header & Card */}
      <div className="glass-card relative overflow-hidden rounded-[26px]">
        <div className="space-y-5 p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3.5">
              <div className="rounded-full bg-gradient-to-tr from-[#CAD8B8] to-[#B4C5D8] p-[2px]">
                <img
                  src={user.avatar_url}
                  alt={user.display_name}
                  className="h-16 w-16 rounded-full border-2 border-[#FFFFFF] object-cover dark:border-[#1B1D1B]"
                />
              </div>
              <div>
                <h1 className="text-[24px] font-extrabold leading-none tracking-tight">
                  {user.display_name}
                </h1>
                <p className="text-muted mt-1 font-serif text-sm italic">@{user.username}</p>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setShowStatsSheet(true)}
                aria-label="Learning stats"
                className="icon-btn h-9 w-9 text-[#4A627A] dark:text-[#B4C5D8]"
              >
                <BarChart3 className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={toggleDark}
                aria-label="Toggle theme"
                className="icon-btn h-9 w-9"
              >
                {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>
              <button
                type="button"
                onClick={logout}
                aria-label="Sign out"
                className="icon-btn h-9 w-9 text-[#9B5546] dark:text-[#DFB0A6]"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          </div>

          {user.bio && <p className="text-sm leading-relaxed opacity-85">{user.bio}</p>}

          <div className="grid grid-cols-3 divide-x divide-[#DFD9CC] rounded-2xl border border-[#DFD9CC] bg-[#FAF8F3] py-3 text-center dark:divide-[#2C302C] dark:border-[#2C302C] dark:bg-[#141614]">
            <div>
              <p className="font-mono text-lg font-extrabold leading-none">{user.followers_count}</p>
              <p className="text-muted mt-1 text-[11px] font-medium uppercase tracking-wider">Followers</p>
            </div>
            <div>
              <p className="font-mono text-lg font-extrabold leading-none">{user.following_count}</p>
              <p className="text-muted mt-1 text-[11px] font-medium uppercase tracking-wider">Following</p>
            </div>
            <div>
              <p className="font-mono text-lg font-extrabold leading-none">{creations.length}</p>
              <p className="text-muted mt-1 text-[11px] font-medium uppercase tracking-wider">Creations</p>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {displayTags.map((tag) => (
              <span key={tag} className="pill-muted rounded-full px-3 py-1 font-mono text-[11px] font-medium">
                {tag}
              </span>
            ))}
          </div>

          <div className="flex items-center justify-between border-t border-[#DFD9CC] pt-4 dark:border-[#2C302C]">
            <h2 className="text-sm font-bold uppercase tracking-wider text-[#5C5950] dark:text-[#A3A095]">Creations</h2>
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="btn-highlighter inline-flex items-center gap-1 rounded-full px-3.5 py-1.5 text-xs font-extrabold"
            >
              <Plus className="h-3.5 w-3.5" />
              Post Reel
            </button>
          </div>

          {loadingProfile ? (
            <SkeletonCard />
          ) : creations.length === 0 ? (
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="flex w-full flex-col items-center justify-center rounded-2xl border border-dashed border-[#D9D3C5] py-8 text-center transition hover:border-[#6E8B64] dark:border-[#2C302C] dark:hover:border-[#CAD8B8]"
            >
              <Plus className="mb-2 h-6 w-6 text-[#5D7253] dark:text-[#CAD8B8]" />
              <p className="text-sm font-bold">Create your first Reel</p>
              <p className="text-muted mt-0.5 text-xs">Share a concept or upload a short video</p>
            </button>
          ) : (
            <div className="grid grid-cols-3 gap-2">
              {creations.map((post) => (
                <div
                  key={post.id}
                  className="relative aspect-[3/4] overflow-hidden rounded-2xl border border-[#DFD9CC] bg-[#1D211E] text-white dark:border-[#2C302C]"
                >
                  <button
                    type="button"
                    onClick={() => setReelOpenLessonId(post.id)}
                    className="h-full w-full text-left"
                  >
                    <ReelVideoCanvas lesson={post} active={false} compact />
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
                    <div className="absolute bottom-1.5 left-1.5 right-1.5 space-y-0.5">
                      <p className="line-clamp-1 text-[11px] font-bold">{post.title}</p>
                      <div className="flex items-center gap-2 font-mono text-[10px] font-bold text-white/80">
                        <span className="inline-flex items-center gap-0.5">
                          <Eye className="h-2.5 w-2.5" />
                          {formatCompactCount(post.view_count)}
                        </span>
                        <span className="inline-flex items-center gap-0.5">
                          <Heart className="h-2.5 w-2.5" />
                          {formatCompactCount(post.like_count)}
                        </span>
                      </div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      setConfirmDeleteLesson(post)
                    }}
                    aria-label={`Delete ${post.title}`}
                    className="absolute left-1.5 top-1.5 z-10 flex h-7 w-7 items-center justify-center rounded-full bg-black/55 text-[#DFB0A6] backdrop-blur-md transition hover:bg-[#9B5546] hover:text-white"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {stats && (
            <button
              type="button"
              onClick={() => setShowStatsSheet(true)}
              className="flex w-full items-center justify-between rounded-2xl border border-[#DFD9CC] bg-[#FAF8F3] p-3.5 text-left transition hover:border-[#B7C6A5] dark:border-[#2C302C] dark:bg-[#141614]"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#CAD8B8]/40 text-[#3B4C35] dark:bg-[#CAD8B8]/15 dark:text-[#CAD8B8]">
                  <Award className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-sm font-bold">
                    {stats.knowledge.quiz_accuracy_pct}% quiz accuracy • {stats.retention.saved_items_count} saved
                  </p>
                  <p className="text-muted text-xs">View study progress & milestones</p>
                </div>
              </div>
              <Sparkles className="h-4 w-4 text-[#5D7253] dark:text-[#CAD8B8]" />
            </button>
          )}
        </div>
      </div>

      {/* Edit Profile Sheet */}
      {showEditSheet && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-sm">
          <form onSubmit={handleSaveProfile} className="sheet-panel max-h-[88vh] w-full max-w-[430px] space-y-4 overflow-y-auto rounded-t-[28px] p-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold">Edit Profile</h3>
              <button type="button" onClick={() => setShowEditSheet(false)} className="icon-btn h-9 w-9">
                <X className="h-5 w-5" />
              </button>
            </div>

            <input
              type="text"
              value={editDisplayName}
              onChange={(e) => setEditDisplayName(e.target.value)}
              placeholder="Display name"
              className="input-field"
            />

            <textarea
              rows={2}
              value={editBio}
              onChange={(e) => setEditBio(e.target.value)}
              placeholder="Short bio..."
              className="input-field"
            />

            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value as typeof difficulty)}
              className="input-field"
            >
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
            </select>

            <div className="flex flex-wrap gap-2">
              {categories.map((cat) => {
                const active = selectedInterests.includes(cat.id)
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => toggleInterest(cat.id)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-bold ${
                      active ? 'btn-highlighter' : 'pill-muted'
                    }`}
                  >
                    {cat.name.split(' ')[0]}
                  </button>
                )
              })}
            </div>

            {saveMessage && <p className="text-sm font-bold text-[#15803D] dark:text-[#4ADE80]">{saveMessage}</p>}

            <button type="submit" className="btn-highlighter w-full rounded-full py-3.5 text-base font-bold">
              Save Changes
            </button>
          </form>
        </div>
      )}

      {/* Learning Stats Sheet */}
      {showStatsSheet && stats && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-sm">
          <div className="sheet-panel max-h-[85vh] w-full max-w-[430px] space-y-4 overflow-y-auto rounded-t-[28px] p-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold">Learning Stats</h3>
              <button type="button" onClick={() => setShowStatsSheet(false)} className="icon-btn h-9 w-9">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 divide-x divide-y divide-[#DFD9CC] overflow-hidden rounded-2xl border border-[#DFD9CC] bg-[#FFFFFF] dark:divide-[#2C302C] dark:border-[#2C302C] dark:bg-[#1B1D1B]">
              <div className="p-4">
                <p className="text-muted font-mono text-[11px] font-semibold uppercase tracking-wider">Knowledge</p>
                <p className="mt-1 font-serif text-3xl font-bold">{stats.knowledge.quiz_accuracy_pct}%</p>
                <p className="text-muted text-xs">{stats.knowledge.quizzes_completed} quizzes</p>
              </div>
              <div className="p-4">
                <p className="text-muted font-mono text-[11px] font-semibold uppercase tracking-wider">Saved</p>
                <p className="mt-1 font-serif text-3xl font-bold">{stats.retention.saved_items_count}</p>
                <p className="text-muted text-xs">items in library</p>
              </div>
              <div className="p-4">
                <p className="text-muted font-mono text-[11px] font-semibold uppercase tracking-wider">Focus</p>
                <p className="mt-1 font-serif text-3xl font-bold">{stats.focus.total_focus_minutes}m</p>
                <p className="text-muted text-xs">{stats.focus.completed_sessions} sprints</p>
              </div>
              <div className="p-4">
                <p className="text-muted font-mono text-[11px] font-semibold uppercase tracking-wider">Explored</p>
                <p className="mt-1 font-serif text-3xl font-bold">{stats.exploration.topics_explored}</p>
                <p className="text-muted text-xs">topics</p>
              </div>
            </div>

            <div className="space-y-2.5 pt-1">
              <p className="text-muted font-mono text-xs font-semibold uppercase tracking-wider">Milestones</p>
              <div className="flex flex-wrap gap-2">
                {stats.achievements.map((ach) => (
                  <span
                    key={ach.key}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold ${
                      ach.unlocked
                        ? 'border border-[#AAB996] bg-[#CAD8B8] text-[#181A17]'
                        : 'pill-muted opacity-55'
                    }`}
                  >
                    {ach.unlocked ? '✓ ' : ''}{ach.title}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      <CreatePostModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={(newLesson) => {
          setCreations((prev) => [newLesson, ...prev])
          void refreshUser()
        }}
      />

      <ReelPlayerOverlay
        lessons={creations}
        initialLessonId={reelOpenLessonId}
        onClose={() => setReelOpenLessonId(null)}
        onOpenDetails={(l) => setDetailLesson(l)}
        onOpenComments={(l) => setCommentsLesson(l)}
        onOpenSave={(l) => setSaveTarget({ lesson: l })}
        onOpenCreator={(u) => {
          setReelOpenLessonId(null)
          navigate(`/creators/${u}`)
        }}
        onToggleLike={handleToggleLike}
        onShare={handleShare}
        onToggleFollow={() => {}}
        onAskTutor={(l) => openTutor({ lessonId: l.id, lessonTitle: l.title })}
        onViewRecorded={(lid, vc) =>
          updateLessonInCreations(lid, (l) => ({ ...l, view_count: vc }))
        }
        onDelete={handleDeleteLesson}
      />

      <LessonDetailModal
        lesson={detailLesson}
        onClose={() => setDetailLesson(null)}
        onOpenCreator={(u) => navigate(`/creators/${u}`)}
        onOpenConcept={(slug) => navigate(`/concepts/${slug}`)}
        onToggleLike={handleToggleLike}
        onOpenSave={(l, c) => setSaveTarget({ lesson: l, concept: c })}
        onShare={handleShare}
        onAskTutor={(l) => openTutor({ lessonId: l.id, lessonTitle: l.title })}
        onDelete={handleDeleteLesson}
      />

      {confirmDeleteLesson && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 px-5 backdrop-blur-sm">
          <div className="sheet-panel w-full max-w-[360px] space-y-4 rounded-[24px] p-5 shadow-2xl">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#C98A7C]/20 text-[#9B5546] dark:text-[#DFB0A6]">
                <Trash2 className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-bold">Delete uploaded reel?</h3>
                <p className="text-muted line-clamp-1 text-xs">{confirmDeleteLesson.title}</p>
              </div>
            </div>
            <p className="text-muted text-sm">
              This permanently removes your reel and uploaded video from Curio.
            </p>
            <div className="flex gap-2.5">
              <button
                type="button"
                disabled={deletingLesson}
                onClick={() => setConfirmDeleteLesson(null)}
                className="pill-muted flex-1 rounded-full py-2.5 text-sm font-bold"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deletingLesson}
                onClick={async () => {
                  setDeletingLesson(true)
                  try {
                    await handleDeleteLesson(confirmDeleteLesson.id)
                    setConfirmDeleteLesson(null)
                  } finally {
                    setDeletingLesson(false)
                  }
                }}
                className="flex-1 rounded-full bg-[#9B5546] py-2.5 text-sm font-bold text-white"
              >
                {deletingLesson ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      <CommentsSheet
        lessonId={commentsLesson?.id || null}
        onClose={() => setCommentsLesson(null)}
        onCountChange={(lid, delta) =>
          updateLessonInCreations(lid, (l) => ({ ...l, comment_count: Math.max(0, l.comment_count + delta) }))
        }
        onNeedAuth={() => setCommentsLesson(null)}
      />

      <SaveSheet
        lesson={saveTarget?.lesson || null}
        initialConcept={saveTarget?.concept || null}
        onClose={() => setSaveTarget(null)}
        onNeedAuth={() => setSaveTarget(null)}
      />
    </div>
  )
}
