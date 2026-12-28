import { useEffect, useState } from 'react'
import {
  ArrowLeft,
  Bookmark,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Heart,
  Layers,
  Pause,
  Play,
  Share2,
  Sparkles,
  Star,
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { apiRequest } from '../../lib/api'
import { getLessonPalette } from '../../lib/visuals'
import type { ConceptSummary, LessonCard } from '../../types/api'
import { KnowledgeCheckCard } from './KnowledgeCheckCard'

interface LessonDetailModalProps {
  lesson: LessonCard | null
  onClose: () => void
  onOpenCreator: (username: string) => void
  onOpenConcept: (slug: string) => void
  onToggleLike: (lessonId: string) => void
  onOpenSave: (lesson: LessonCard, concept?: ConceptSummary) => void
  onShare: (lessonId: string) => void
  onAskTutor: (lesson: LessonCard) => void
  onMarkedComplete?: (lessonId: string) => void
}

function HeroVisualPlayer({ lesson }: { lesson: LessonCard }) {
  const palette = getLessonPalette(lesson.format)
  const asset = lesson.assets[0]
  const meta = asset?.asset_metadata || {}

  const [prevalence, setPrevalence] = useState<number>(meta.default_prevalence_per_1000 ?? 1)
  const [altitudeKm, setAltitudeKm] = useState<number>(20200)
  const [cartAPos, setCartAPos] = useState<number>(25)
  const scenes: Array<{ time: string; caption: string }> = meta.scenes || []
  const [sceneIdx, setSceneIdx] = useState<number>(0)
  const [playing, setPlaying] = useState<boolean>(false)

  useEffect(() => {
    setSceneIdx(0)
    setPlaying(false)
  }, [lesson.id])

  useEffect(() => {
    if (!playing || scenes.length === 0) return
    const timer = window.setInterval(() => {
      setSceneIdx((prev) => (prev + 1) % scenes.length)
    }, 2400)
    return () => window.clearInterval(timer)
  }, [playing, scenes.length])

  let content: React.ReactNode = (
    <div className="flex h-full flex-col justify-center px-6 text-center">
      <span className="mx-auto rounded-full bg-black/25 px-3 py-1 font-mono text-xs font-semibold uppercase tracking-wider text-white/90">
        {lesson.topic_name}
      </span>
      <p className="mt-3 text-lg font-bold leading-snug text-white drop-shadow">
        {lesson.learning_objective || lesson.description}
      </p>
    </div>
  )

  if (meta.kind === 'bayes_calculator') {
    const tp = (prevalence / 1000) * 0.99
    const fp = ((1000 - prevalence) / 1000) * 0.01
    const posterior = ((tp / (tp + fp)) * 100).toFixed(1)
    content = (
      <div className="mx-4 rounded-2xl bg-black/40 p-4 backdrop-blur-xl">
        <div className="flex items-center justify-between font-mono text-xs font-bold text-white/85">
          <span>Prevalence: {prevalence}/1000</span>
          <span className="text-[#FACC15]">True odds: {posterior}%</span>
        </div>
        <input
          type="range"
          min={1}
          max={100}
          value={prevalence}
          onChange={(e) => setPrevalence(Number(e.target.value))}
          className="mt-3 w-full accent-[#FACC15]"
        />
      </div>
    )
  } else if (meta.kind === 'time_dilation_slider') {
    const gravBonus = Math.round((altitudeKm / 20200) * 45)
    const velPenalty = altitudeKm > 0 ? Math.max(2, Math.round(7 * Math.sqrt(20200 / Math.max(altitudeKm, 500)))) : 0
    const net = altitudeKm === 0 ? 0 : gravBonus - velPenalty
    content = (
      <div className="mx-4 rounded-2xl bg-black/40 p-4 backdrop-blur-xl">
        <div className="flex items-center justify-between font-mono text-xs font-bold text-white/85">
          <span>{altitudeKm.toLocaleString()} km orbit</span>
          <span className="text-[#FACC15]">{net >= 0 ? `+${net}` : net} us/day</span>
        </div>
        <input
          type="range"
          min={0}
          max={24000}
          step={400}
          value={altitudeKm}
          onChange={(e) => setAltitudeKm(Number(e.target.value))}
          className="mt-3 w-full accent-[#FACC15]"
        />
      </div>
    )
  } else if (meta.kind === 'hotelling_beach') {
    const midpoint = Math.round((cartAPos + 75) / 2)
    content = (
      <div className="mx-4 rounded-2xl bg-black/40 p-4 backdrop-blur-xl">
        <div className="flex justify-between font-mono text-xs font-bold text-white/85">
          <span>Cart A: {cartAPos}%</span>
          <span className="text-[#FACC15]">Share: {midpoint}%</span>
        </div>
        <input
          type="range"
          min={10}
          max={70}
          value={cartAPos}
          onChange={(e) => setCartAPos(Number(e.target.value))}
          className="mt-3 w-full accent-[#FACC15]"
        />
      </div>
    )
  } else if (asset?.asset_type === 'diagram_spec' && Array.isArray(meta.nodes)) {
    content = (
      <div className="mx-4 flex flex-wrap items-center justify-center gap-2 rounded-2xl bg-black/35 p-4 backdrop-blur-xl">
        {meta.nodes.map((node: string) => (
          <span
            key={node}
            className={`rounded-xl px-3 py-1.5 text-xs font-bold ${
              node === meta.focus ? 'bg-[#FACC15] text-[#141413]' : 'bg-white/15 text-white'
            }`}
          >
            {node}
          </span>
        ))}
      </div>
    )
  } else if (scenes.length > 0) {
    const sc = scenes[sceneIdx] || scenes[0]
    content = (
      <div className="px-6 text-center">
        <span className="rounded-full bg-black/35 px-3 py-1 font-mono text-xs text-[#FACC15]">{sc.time}</span>
        <p className="mt-3 text-lg font-bold leading-snug text-white">{sc.caption}</p>
      </div>
    )
  }

  return (
    <div className={`relative h-[280px] w-full overflow-hidden rounded-b-[28px] bg-gradient-to-br ${palette.thumbBg}`}>
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(255,255,255,0.22),transparent_55%)]" />
      <div className="relative flex h-full flex-col justify-center pb-10 pt-14">{content}</div>

      <div className="absolute bottom-3 left-4 right-4 flex items-center gap-3 rounded-full border border-white/20 bg-black/40 px-3 py-2 backdrop-blur-xl">
        <button
          type="button"
          onClick={() => setPlaying((p) => !p)}
          className="flex h-7 w-7 items-center justify-center rounded-full bg-[#FACC15] text-xs font-extrabold text-[#141413]"
          aria-label={playing ? 'Pause' : 'Play'}
        >
          {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
        </button>
        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/25">
          <div
            className="h-full rounded-full bg-[#FACC15] transition-all"
            style={{
              width: scenes.length > 0 ? `${((sceneIdx + 1) / scenes.length) * 100}%` : '45%',
            }}
          />
        </div>
        <span className="font-mono text-xs font-semibold text-white/85">
          {Math.max(1, Math.round(lesson.duration_seconds / 60))}m
        </span>
      </div>
    </div>
  )
}

export function LessonDetailModal({
  lesson,
  onClose,
  onOpenCreator,
  onOpenConcept,
  onToggleLike,
  onOpenSave,
  onShare,
  onAskTutor,
  onMarkedComplete,
}: LessonDetailModalProps) {
  const { user } = useAuth()
  const [expandedText, setExpandedText] = useState(false)

  useEffect(() => {
    setExpandedText(false)
    if (!lesson || !user) return
    apiRequest(`/lessons/${lesson.id}`).catch(() => {})
  }, [lesson?.id, user])

  if (!lesson) return null

  const handleMarkComplete = async () => {
    if (!user) return
    await apiRequest(`/lessons/${lesson.id}/progress`, {
      method: 'POST',
      body: JSON.stringify({ progress_percent: 100, completed: true }),
    })
    onMarkedComplete?.(lesson.id)
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-center bg-black/75 backdrop-blur-sm">
      <div className="notebook-paper relative flex h-full w-full max-w-[430px] flex-col overflow-y-auto pb-10">
        {/* Top Floating Buttons */}
        <div className="pointer-events-none fixed top-4 z-50 flex w-full max-w-[430px] items-center justify-between px-4">
          <button
            type="button"
            onClick={onClose}
            aria-label="Back"
            className="pointer-events-auto flex h-11 w-11 items-center justify-center rounded-full border border-white/25 bg-black/50 text-white backdrop-blur-xl"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={() => onOpenSave(lesson)}
            aria-label="Save lesson"
            className="pointer-events-auto flex h-11 w-11 items-center justify-center rounded-full border border-white/25 bg-black/50 text-white backdrop-blur-xl"
          >
            <Bookmark className={`h-5 w-5 ${lesson.is_saved ? 'fill-[#FACC15] text-[#FACC15]' : ''}`} />
          </button>
        </div>

        <HeroVisualPlayer lesson={lesson} />

        <div className="space-y-5 px-5 pt-5">
          <div>
            <h2 className="text-[26px] font-bold leading-tight tracking-tight">{lesson.title}</h2>
            <p className="text-muted mt-2 text-[15px] leading-snug">{lesson.description}</p>

            <button
              type="button"
              onClick={() => setExpandedText((e) => !e)}
              className="mt-2 inline-flex items-center gap-1 text-sm font-bold text-[#1D4ED8] dark:text-[#60A5FA]"
            >
              {expandedText ? 'Hide notes' : 'Read full lesson'}
              {expandedText ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </button>

            {expandedText && (
              <div className="glass-card mt-3 space-y-2.5 rounded-2xl p-4 text-[15px] leading-relaxed">
                {lesson.body_markdown.split('\n\n').map((para, idx) => (
                  <p key={idx}>{para.replace(/\*\*/g, '')}</p>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => {
                onClose()
                onOpenCreator(lesson.creator.username)
              }}
              className="flex items-center gap-3 text-left"
            >
              <img
                src={lesson.creator.avatar_url}
                alt={lesson.creator.display_name}
                className="h-10 w-10 rounded-full border border-[#D6CFC0] dark:border-[#2F323C]"
              />
              <div>
                <p className="text-muted text-xs">By</p>
                <p className="text-base font-semibold leading-tight">{lesson.creator.display_name}</p>
              </div>
            </button>
            <div className="flex items-center gap-1 font-mono text-xs font-bold text-[#EA580C] dark:text-[#FB923C]">
              <span className="capitalize">{lesson.difficulty}</span>
              <Star className="h-4 w-4 fill-current" />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onToggleLike(lesson.id)}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2.5 text-sm font-semibold ${
                lesson.is_liked
                  ? 'border border-[#DC2626]/30 bg-[#DC2626]/15 text-[#DC2626] dark:text-[#F87171]'
                  : 'pill-muted'
              }`}
            >
              <Heart className={`h-4 w-4 ${lesson.is_liked ? 'fill-current' : ''}`} />
              {lesson.like_count}
            </button>
            <button
              type="button"
              onClick={() => onShare(lesson.id)}
              className="pill-muted inline-flex items-center gap-1.5 rounded-full px-4 py-2.5 text-sm font-semibold"
            >
              <Share2 className="h-4 w-4" />
              Share
            </button>
            <button
              type="button"
              onClick={() => onAskTutor(lesson)}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-[#1D4ED8] px-4 py-2.5 text-sm font-bold text-white shadow-sm dark:bg-[#2563EB]"
            >
              <Sparkles className="h-4 w-4" />
              Ask AI
            </button>
          </div>

          {lesson.concepts.length > 0 && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold">Concepts</h3>
                <span className="text-muted font-mono text-xs">{lesson.concepts.length}</span>
              </div>
              {lesson.concepts.map((c) => (
                <div
                  key={c.id}
                  className="glass-card flex items-center justify-between gap-3 rounded-2xl px-4 py-3.5"
                >
                  <button
                    type="button"
                    onClick={() => {
                      onClose()
                      onOpenConcept(c.slug)
                    }}
                    className="flex min-w-0 flex-1 items-center gap-3 text-left"
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#141413] text-[#FAF7F0] dark:bg-[#F5F2EA] dark:text-[#141413]">
                      <Layers className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-base font-semibold">{c.title}</p>
                      <p className="text-muted truncate text-xs">{c.topic_name}</p>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenSave(lesson, c)}
                    className="inline-flex shrink-0 items-center gap-1 text-xs font-bold text-[#1D4ED8] dark:text-[#FACC15]"
                  >
                    Save <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {lesson.quizzes.map((quiz) => (
            <KnowledgeCheckCard key={quiz.id} quiz={quiz} sourceLessonTitle={lesson.title} />
          ))}

          {user && !lesson.completed && (
            <button
              type="button"
              onClick={handleMarkComplete}
              className="btn-highlighter flex w-full items-center justify-center gap-2 rounded-full py-3.5 text-base font-bold"
            >
              <CheckCircle2 className="h-5 w-5" />
              Complete Lesson
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
