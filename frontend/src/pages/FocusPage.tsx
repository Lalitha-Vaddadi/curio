import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  Bell,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Plus,
  Rocket,
  ShieldAlert,
  Timer,
} from 'lucide-react'
import { EmptyState, ErrorState, SkeletonCard } from '../components/common/States'
import { useAuth } from '../context/AuthContext'
import { apiRequest } from '../lib/api'
import type { FocusSession, FocusSummaryResponse } from '../types/api'

const DURATIONS = [3, 5, 10, 15, 25]

function getWeekDays() {
  const today = new Date()
  const sunday = new Date(today)
  sunday.setDate(today.getDate() - today.getDay())
  const names = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(sunday)
    d.setDate(sunday.getDate() + i)
    return {
      label: names[i],
      dateNum: d.getDate(),
      isToday: d.toDateString() === today.toDateString(),
    }
  })
}

export function FocusPage() {
  const { user } = useAuth()
  const navigate = useNavigate()

  const [summary, setSummary] = useState<FocusSummaryResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedMinutes, setSelectedMinutes] = useState(5)
  const [activeSession, setActiveSession] = useState<FocusSession | null>(null)
  const [confirmExit, setConfirmExit] = useState(false)
  const [showPicker, setShowPicker] = useState(false)
  const [busy, setBusy] = useState(false)

  const week = getWeekDays()
  const monthLabel = new Date().toLocaleString('en-US', { month: 'long' })
  const rangeLabel = `${monthLabel} ${week[0].dateNum}–${week[6].dateNum}`

  const loadSummary = async () => {
    if (!user) {
      setLoading(false)
      return
    }
    setLoading(true)
    setError(null)
    try {
      const res = await apiRequest<FocusSummaryResponse>('/focus/summary')
      setSummary(res)
      setActiveSession(res.active_session)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to load Focus')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadSummary()
  }, [user?.id])

  if (!user) {
    return (
      <div className="space-y-5 pt-2">
        <h1 className="text-[32px] font-bold">Focus</h1>
        <EmptyState
          icon={<Timer className="h-6 w-6" />}
          title="No-swipe focus"
          description="Sign in to run timed lesson sequences."
          action={
            <button
              type="button"
              onClick={() => navigate('/profile')}
              className="btn-highlighter rounded-full px-6 py-3 text-sm font-bold"
            >
              Sign In
            </button>
          }
        />
      </div>
    )
  }

  const handleStart = async (mins = selectedMinutes) => {
    setBusy(true)
    setError(null)
    try {
      const session = await apiRequest<FocusSession>('/focus/sessions', {
        method: 'POST',
        body: JSON.stringify({
          duration_target_minutes: mins,
          no_swipe_mode: true,
          lesson_count: 3,
        }),
      })
      setActiveSession(session)
      setShowPicker(false)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not start session')
    } finally {
      setBusy(false)
    }
  }

  const handleCompleteItem = async (itemId: string) => {
    if (!activeSession) return
    setBusy(true)
    try {
      const updated = await apiRequest<FocusSession>(
        `/focus/sessions/${activeSession.id}/items/${itemId}/complete`,
        { method: 'POST' }
      )
      setActiveSession(updated.status === 'active' ? updated : null)
      if (updated.status === 'completed') {
        await loadSummary()
      }
    } finally {
      setBusy(false)
    }
  }

  const handleExitSession = async () => {
    if (!activeSession) return
    setBusy(true)
    try {
      await apiRequest(`/focus/sessions/${activeSession.id}/exit`, { method: 'POST' })
      setActiveSession(null)
      setConfirmExit(false)
      await loadSummary()
    } finally {
      setBusy(false)
    }
  }

  const currentItem = activeSession?.items.find((i) => i.completion_status === 'pending')

  return (
    <div className="space-y-6 pt-1">
      <header className="flex items-center justify-between">
        <button type="button" onClick={() => navigate('/')} aria-label="Back to Discover" className="icon-btn h-11 w-11">
          <ArrowLeft className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-2 text-lg font-bold">
          <ChevronLeft className="h-4 w-4 opacity-50" />
          <span>{rangeLabel}</span>
          <ChevronRight className="h-4 w-4 opacity-50" />
        </div>

        <button type="button" onClick={() => navigate('/profile')} aria-label="Notifications" className="icon-btn h-11 w-11">
          <Bell className="h-5 w-5" />
        </button>
      </header>

      {/* 7-Day Circular Ring Strip */}
      <div className="grid grid-cols-7 gap-1.5 text-center">
        {week.map((day) => (
          <div key={day.label} className="flex flex-col items-center gap-2">
            <span className="text-muted font-mono text-[11px] font-medium">{day.label}</span>
            <div
              className={`flex h-11 w-11 items-center justify-center rounded-full font-mono text-xs font-extrabold ${
                day.isToday
                  ? 'border-[2.5px] border-[#141413] bg-[#FACC15] text-[#141413] shadow-[0_2px_0_rgba(20,20,19,0.2)] dark:border-[#FACC15] dark:bg-[#FACC15]/20 dark:text-[#FACC15]'
                  : 'border-[1.5px] border-[#D6CFC0] bg-[#FFFEFA] text-[#545149] dark:border-[#2F323C] dark:bg-[#1D1F24] dark:text-[#A8A49B]'
              }`}
            >
              {day.isToday ? `${summary?.completed_sessions || 0}/3` : day.dateNum}
            </div>
          </div>
        ))}
      </div>

      {loading ? (
        <SkeletonCard />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void loadSummary()} />
      ) : activeSession && currentItem ? (
        /* Active No-Swipe Focus Runner */
        <section className="glass-card space-y-4 rounded-[24px] p-5">
          <div className="flex items-center justify-between">
            <span className="rounded-full border border-[#141413]/15 bg-[#FACC15] px-3 py-1 font-mono text-xs font-extrabold text-[#141413]">
              {activeSession.duration_target_minutes}m No-Swipe
            </span>
            <button
              type="button"
              onClick={() => setConfirmExit(true)}
              className="text-muted text-xs font-bold hover:text-[#DC2626] dark:hover:text-[#F87171]"
            >
              Exit
            </button>
          </div>

          <div className="flex gap-1.5">
            {activeSession.items.map((it) => (
              <div
                key={it.id}
                className={`h-1.5 flex-1 rounded-full ${
                  it.completion_status === 'completed'
                    ? 'bg-[#15803D] dark:bg-[#4ADE80]'
                    : it.id === currentItem.id
                    ? 'bg-[#FACC15]'
                    : 'bg-[#D6CFC0] dark:bg-[#2F323C]'
                }`}
              />
            ))}
          </div>

          <div>
            <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#1D4ED8] dark:text-[#60A5FA]">
              Lesson {currentItem.position + 1} / {activeSession.items.length}
            </p>
            <h2 className="mt-1 text-2xl font-bold leading-tight">{currentItem.lesson.title}</h2>
            <div className="mt-3 space-y-2.5 rounded-2xl border border-[#D6CFC0] bg-[#FAF7F0] p-4 text-[15px] leading-relaxed dark:border-[#2F323C] dark:bg-[#141517]">
              {currentItem.lesson.body_markdown.split('\n\n').map((p, idx) => (
                <p key={idx}>{p.replace(/\*\*/g, '')}</p>
              ))}
            </div>
          </div>

          <button
            type="button"
            disabled={busy}
            onClick={() => void handleCompleteItem(currentItem.id)}
            className="btn-highlighter flex w-full items-center justify-center gap-2 rounded-full py-3.5 text-base font-bold"
          >
            <CheckCircle2 className="h-5 w-5" />
            Complete & Next
          </button>

          {confirmExit && (
            <div className="rounded-2xl border border-[#EA580C]/40 bg-[#EA580C]/10 p-4 text-sm">
              <div className="flex items-start gap-2.5">
                <ShieldAlert className="h-5 w-5 shrink-0 text-[#EA580C] dark:text-[#FB923C]" />
                <div>
                  <p className="font-bold">Leave focus session?</p>
                  <p className="text-muted mt-0.5 text-xs">Past streaks stay safe.</p>
                  <div className="mt-3 flex gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmExit(false)}
                      className="pill-muted rounded-full px-4 py-1.5 text-xs font-bold"
                    >
                      Stay
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleExitSession()}
                      className="rounded-full bg-[#DC2626] px-4 py-1.5 text-xs font-bold text-white"
                    >
                      Exit
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </section>
      ) : (
        <section className="space-y-3.5">
          <div className="flex items-baseline justify-between">
            <h2 className="text-xl font-bold">
              Schedule <span className="text-muted ml-1 font-serif text-base font-normal italic">Today</span>
            </h2>
            <span className="font-mono text-xs font-bold text-[#1D4ED8] dark:text-[#FACC15]">
              {summary?.total_focused_minutes || 0} min total
            </span>
          </div>

          <div
            onClick={() => setShowPicker(true)}
            className="relative cursor-pointer overflow-hidden rounded-[24px] border-[1.5px] border-[#141413]/20 bg-gradient-to-br from-[#1E3A8A] via-[#1D4ED8] to-[#0F172A] p-4 text-white shadow-lg"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#FACC15] text-[#141413]">
                  <Rocket className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold">No-Swipe Sprint</h3>
                  <p className="font-mono text-xs text-white/80">{selectedMinutes} min • 3 lessons</p>
                </div>
              </div>
              <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-bold">Start</span>
            </div>
            <div className="mt-4 flex items-center justify-between font-mono text-xs font-semibold text-white/85">
              <span>{summary?.current_streak_days || 0}d streak</span>
              <span>Tap to begin &gt;</span>
            </div>
          </div>

          {(summary?.recent_sessions || []).slice(0, 3).map((sess) => {
            const doneCount = sess.items.filter((i) => i.completion_status === 'completed').length
            const pct = sess.items.length ? Math.round((doneCount / sess.items.length) * 100) : 0
            return (
              <div key={sess.id} className="glass-card relative overflow-hidden rounded-[22px] p-4">
                <div
                  className="pointer-events-none absolute inset-y-0 left-0 bg-[#FACC15]/25 dark:bg-[#FACC15]/15"
                  style={{ width: `${pct}%` }}
                />
                <div className="relative flex items-center justify-between">
                  <div>
                    <h4 className="text-base font-bold capitalize">{sess.status} Sprint</h4>
                    <p className="text-muted font-mono text-xs">{sess.duration_target_minutes} min</p>
                  </div>
                  <span className="font-mono text-sm font-bold text-[#1D4ED8] dark:text-[#FACC15]">{pct}%</span>
                </div>
              </div>
            )
          })}

          <div className="flex justify-center pt-2">
            <button
              type="button"
              onClick={() => setShowPicker(true)}
              aria-label="New focus session"
              className="icon-btn h-12 w-12 hover:bg-[#FACC15] hover:text-[#141413]"
            >
              <Plus className="h-5 w-5" />
            </button>
          </div>
        </section>
      )}

      {showPicker && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-sm">
          <div className="sheet-panel w-full max-w-[430px] space-y-5 rounded-t-[28px] p-5 shadow-2xl">
            <h3 className="text-xl font-bold">Choose Duration</h3>
            <div className="flex flex-wrap gap-2.5">
              {DURATIONS.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setSelectedMinutes(m)}
                  className={`rounded-full px-5 py-2.5 font-mono text-sm font-bold ${
                    selectedMinutes === m ? 'btn-highlighter' : 'pill-muted'
                  }`}
                >
                  {m} min
                </button>
              ))}
            </div>
            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => setShowPicker(false)}
                className="pill-muted flex-1 rounded-full py-3 text-sm font-bold"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleStart(selectedMinutes)}
                className="btn-highlighter flex-1 rounded-full py-3 text-sm font-bold"
              >
                {busy ? 'Starting...' : 'Begin'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
