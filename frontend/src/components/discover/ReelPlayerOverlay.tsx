import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowLeft,
  Bookmark,
  ChevronDown,
  ChevronUp,
  Eye,
  Heart,
  MessageCircle,
  Share2,
  Sparkles,
  Trash2,
  UserCheck,
  UserPlus,
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { apiRequest } from '../../lib/api'
import { formatCompactCount } from '../../lib/visuals'
import type { LessonCard, Quiz } from '../../types/api'
import { KnowledgeCheckCard } from './KnowledgeCheckCard'
import { ReelVideoCanvas } from './ReelVideoCanvas'

interface ReelPlayerOverlayProps {
  lessons: LessonCard[]
  initialLessonId: string | null
  onClose: () => void
  onOpenDetails: (lesson: LessonCard) => void
  onOpenComments: (lesson: LessonCard) => void
  onOpenSave: (lesson: LessonCard) => void
  onOpenCreator: (username: string) => void
  onToggleLike: (lessonId: string) => void
  onShare: (lessonId: string) => void
  onToggleFollow: (creatorId: string) => void
  onAskTutor: (lesson: LessonCard) => void
  onViewRecorded: (lessonId: string, viewCount: number) => void
  onDelete?: (lessonId: string) => Promise<void> | void
}

type ReelSlide =
  | { type: 'lesson'; key: string; lesson: LessonCard }
  | { type: 'quiz'; key: string; quiz: Quiz; sourceLessonTitle: string }

export function ReelPlayerOverlay({
  lessons,
  initialLessonId,
  onClose,
  onOpenDetails,
  onOpenComments,
  onOpenSave,
  onOpenCreator,
  onToggleLike,
  onShare,
  onToggleFollow,
  onAskTutor,
  onViewRecorded,
  onDelete,
}: ReelPlayerOverlayProps) {
  const { user } = useAuth()
  const containerRef = useRef<HTMLDivElement | null>(null)
  const itemRefs = useRef<Record<string, HTMLDivElement | null>>({})
  const [activeId, setActiveId] = useState<string | null>(initialLessonId)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const viewedSet = useRef<Set<string>>(new Set())

  // Hold-and-slide-up gesture state
  const holdTimerRef = useRef<number | null>(null)
  const gestureStartY = useRef<number | null>(null)
  const isHeldRef = useRef<boolean>(false)
  const [holdArmed, setHoldArmed] = useState<boolean>(false)
  const [slideDelta, setSlideDelta] = useState<number>(0)

  // Build vertical Reels stream with quizzes randomly/automatically triggered every 2-4 reels
  const reelSlides = useMemo<ReelSlide[]>(() => {
    if (!initialLessonId || lessons.length === 0) return []

    const quizPool: Array<{ quiz: Quiz; lessonTitle: string }> = []
    for (const l of lessons) {
      for (const q of l.quizzes || []) {
        quizPool.push({ quiz: q, lessonTitle: l.title })
      }
    }

    const shuffledQuizzes = [...quizPool].sort(() => Math.random() - 0.5)

    const startIdx = Math.max(0, lessons.findIndex((l) => l.id === initialLessonId))
    const orderedLessons = [...lessons.slice(startIdx), ...lessons.slice(0, startIdx)]

    const slides: ReelSlide[] = []
    let nextQuizAt = 2 + Math.floor(Math.random() * 2)
    let qIdx = 0

    orderedLessons.forEach((lesson, idx) => {
      slides.push({ type: 'lesson', key: `lesson-${lesson.id}`, lesson })
      const reelsSeen = idx + 1
      if (shuffledQuizzes.length > 0 && reelsSeen === nextQuizAt && idx < orderedLessons.length - 1) {
        const picked = shuffledQuizzes[qIdx % shuffledQuizzes.length]
        slides.push({
          type: 'quiz',
          key: `quiz-${picked.quiz.id}-${idx}`,
          quiz: picked.quiz,
          sourceLessonTitle: picked.lessonTitle,
        })
        qIdx += 1
        nextQuizAt += 3 + Math.floor(Math.random() * 2)
      }
    })

    return slides
  }, [initialLessonId, lessons.length])

  const lessonMap = useMemo(() => new Map(lessons.map((l) => [l.id, l])), [lessons])

  useEffect(() => {
    if (!initialLessonId) return
    setActiveId(initialLessonId)
    if (containerRef.current) {
      containerRef.current.scrollTo({ top: 0, behavior: 'auto' })
    }
  }, [initialLessonId])

  useEffect(() => {
    if (!initialLessonId || !containerRef.current) return
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.65) {
            const id = entry.target.getAttribute('data-lesson-id')
            if (id) {
              setActiveId(id)
              if (!viewedSet.current.has(id)) {
                viewedSet.current.add(id)
                apiRequest<{ lesson_id: string; view_count: number }>(`/lessons/${id}/view`, {
                  method: 'POST',
                })
                  .then((res) => onViewRecorded(res.lesson_id, res.view_count))
                  .catch(() => {})
              }
            } else {
              setActiveId(null)
            }
          }
        }
      },
      { root: containerRef.current, threshold: 0.65 }
    )

    Object.values(itemRefs.current).forEach((el) => {
      if (el) observer.observe(el)
    })

    return () => observer.disconnect()
  }, [initialLessonId, reelSlides.length])

  if (!initialLessonId) return null

  const clearHold = () => {
    if (holdTimerRef.current) {
      window.clearTimeout(holdTimerRef.current)
      holdTimerRef.current = null
    }
    gestureStartY.current = null
    isHeldRef.current = false
    setHoldArmed(false)
    setSlideDelta(0)
  }

  const handlePointerDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('button')) return
    gestureStartY.current = e.clientY
    isHeldRef.current = false
    setHoldArmed(false)
    holdTimerRef.current = window.setTimeout(() => {
      isHeldRef.current = true
      setHoldArmed(true)
    }, 360)
  }

  const handlePointerMove = (e: React.PointerEvent, lesson: LessonCard) => {
    if (gestureStartY.current === null) return
    const delta = e.clientY - gestureStartY.current
    if (!isHeldRef.current && Math.abs(delta) > 16) {
      if (holdTimerRef.current) {
        window.clearTimeout(holdTimerRef.current)
        holdTimerRef.current = null
      }
      return
    }
    if (isHeldRef.current) {
      setSlideDelta(Math.min(0, delta))
      if (delta < -48) {
        clearHold()
        onOpenDetails(lesson)
      }
    }
  }

  const scrollToNextSlide = (currentIndex: number) => {
    const nextSlide = reelSlides[currentIndex + 1]
    if (!nextSlide) return
    const el = itemRefs.current[nextSlide.key]
    el?.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <div className="fixed inset-0 z-40 flex justify-center bg-[#121211]">
      <div className="relative h-full w-full max-w-[430px] bg-[#121211] text-white">
        {/* Top Floating Back + Reels Label */}
        <div className="pointer-events-none fixed top-4 z-30 flex w-full max-w-[430px] items-center justify-between px-4">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close reels"
            className="pointer-events-auto flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-black/50 text-white backdrop-blur-xl"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <span className="rounded-full border border-white/15 bg-black/45 px-3.5 py-1 font-mono text-xs font-bold tracking-wide backdrop-blur-md">
            Reels
          </span>
          <div className="w-11" />
        </div>

        {/* Hold-to-slide-up Visual Feedback Banner */}
        {holdArmed && (
          <div
            className="pointer-events-none fixed left-1/2 top-16 z-30 flex -translate-x-1/2 items-center gap-1.5 rounded-full border border-[#AAB996] bg-[#CAD8B8] px-4 py-1.5 text-xs font-extrabold text-[#181A17] shadow-xl transition-transform"
            style={{ transform: `translate(-50%, ${Math.max(-24, slideDelta * 0.4)}px)` }}
          >
            <ChevronUp className="h-4 w-4 animate-bounce" />
            Slide up for lesson details
          </div>
        )}

        {/* Vertical Snap Scroll Feed (Reels + Auto-Triggered Quizzes) */}
        <div
          ref={containerRef}
          className={`h-full w-full snap-y snap-mandatory ${holdArmed ? 'overflow-hidden' : 'overflow-y-scroll'} no-scrollbar`}
        >
          {reelSlides.map((slide, slideIdx) => {
            if (slide.type === 'quiz') {
              return (
                <div
                  key={slide.key}
                  ref={(el) => {
                    itemRefs.current[slide.key] = el
                  }}
                  className="notebook-paper relative flex h-full w-full shrink-0 snap-start flex-col justify-center px-4 pb-16 pt-16"
                >
                  <div className="max-h-full overflow-y-auto no-scrollbar">
                    <KnowledgeCheckCard
                      quiz={slide.quiz}
                      sourceLessonTitle={slide.sourceLessonTitle}
                    />
                  </div>

                  <div className="mt-4 flex justify-center">
                    <button
                      type="button"
                      onClick={() => scrollToNextSlide(slideIdx)}
                      className="pill-muted inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold"
                    >
                      <ChevronDown className="h-4 w-4" />
                      Continue Reels
                    </button>
                  </div>
                </div>
              )
            }

            const lesson = lessonMap.get(slide.lesson.id) || slide.lesson
            const isActive = activeId === lesson.id
            return (
              <div
                key={slide.key}
                ref={(el) => {
                  itemRefs.current[slide.key] = el
                }}
                data-lesson-id={lesson.id}
                onPointerDown={handlePointerDown}
                onPointerMove={(e) => handlePointerMove(e, lesson)}
                onPointerUp={clearHold}
                onPointerCancel={clearHold}
                className="relative h-full w-full shrink-0 snap-start select-none overflow-hidden"
              >
                <ReelVideoCanvas lesson={lesson} active={isActive} />

                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-64 bg-gradient-to-t from-black/90 via-black/45 to-transparent" />

                {/* Right Vertical Action Rail */}
                <div className="absolute bottom-8 right-3 z-20 flex flex-col items-center gap-4">
                  <button
                    type="button"
                    onClick={() => void onToggleLike(lesson.id)}
                    className="flex flex-col items-center gap-1"
                  >
                    <div className="flex h-11 w-11 items-center justify-center rounded-full bg-black/45 backdrop-blur-md">
                      <Heart className={`h-6 w-6 ${lesson.is_liked ? 'fill-[#C98A7C] text-[#C98A7C]' : 'text-white'}`} />
                    </div>
                    <span className="font-mono text-xs font-bold">{formatCompactCount(lesson.like_count)}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onOpenComments(lesson)}
                    className="flex flex-col items-center gap-1"
                  >
                    <div className="flex h-11 w-11 items-center justify-center rounded-full bg-black/45 backdrop-blur-md">
                      <MessageCircle className="h-6 w-6 text-white" />
                    </div>
                    <span className="font-mono text-xs font-bold">{formatCompactCount(lesson.comment_count)}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onOpenSave(lesson)}
                    className="flex flex-col items-center gap-1"
                  >
                    <div className="flex h-11 w-11 items-center justify-center rounded-full bg-black/45 backdrop-blur-md">
                      <Bookmark className={`h-6 w-6 ${lesson.is_saved ? 'fill-[#CAD8B8] text-[#CAD8B8]' : 'text-white'}`} />
                    </div>
                    <span className="font-mono text-xs font-bold">{formatCompactCount(lesson.save_count)}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => void onShare(lesson.id)}
                    className="flex flex-col items-center gap-1"
                  >
                    <div className="flex h-11 w-11 items-center justify-center rounded-full bg-black/45 backdrop-blur-md">
                      <Share2 className="h-5 w-5 text-white" />
                    </div>
                    <span className="font-mono text-xs font-bold">{formatCompactCount(lesson.share_count)}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onAskTutor(lesson)}
                    className="flex flex-col items-center gap-1"
                  >
                    <div className="flex h-11 w-11 items-center justify-center rounded-full border border-[#AAB996] bg-[#CAD8B8] text-[#181A17] shadow-lg">
                      <Sparkles className="h-5 w-5" />
                    </div>
                    <span className="text-[11px] font-bold text-[#CAD8B8]">Ask AI</span>
                  </button>

                  {user && user.id === lesson.creator.id && onDelete && (
                    <button
                      type="button"
                      disabled={deletingId === lesson.id}
                      onClick={async () => {
                        if (confirmDeleteId !== lesson.id) {
                          setConfirmDeleteId(lesson.id)
                          return
                        }
                        setDeletingId(lesson.id)
                        try {
                          await onDelete(lesson.id)
                          setConfirmDeleteId(null)
                        } finally {
                          setDeletingId(null)
                        }
                      }}
                      aria-label={confirmDeleteId === lesson.id ? 'Confirm delete reel' : 'Delete reel'}
                      className="flex flex-col items-center gap-1"
                    >
                      <div
                        className={`flex h-11 w-11 items-center justify-center rounded-full backdrop-blur-md ${
                          confirmDeleteId === lesson.id
                            ? 'bg-[#9B5546] text-white'
                            : 'bg-black/45 text-[#DFB0A6]'
                        }`}
                      >
                        <Trash2 className="h-5 w-5" />
                      </div>
                      <span className="text-[10px] font-bold text-[#DFB0A6]">
                        {deletingId === lesson.id
                          ? '...'
                          : confirmDeleteId === lesson.id
                          ? 'Tap again'
                          : 'Delete'}
                      </span>
                    </button>
                  )}
                </div>

                {/* Bottom-Left Creator + Title + Views + Hold-Slide-Up Hint */}
                <div className="absolute bottom-6 left-4 right-20 z-20 space-y-2.5">
                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => onOpenCreator(lesson.creator.username)}
                      className="flex items-center gap-2"
                    >
                      <img
                        src={lesson.creator.avatar_url}
                        alt={lesson.creator.display_name}
                        className="h-9 w-9 rounded-full border border-white/50"
                      />
                      <span className="text-sm font-bold">{lesson.creator.display_name}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void onToggleFollow(lesson.creator.id)}
                      className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold ${
                        lesson.creator.is_following
                          ? 'bg-white/20 text-white'
                          : 'bg-[#CAD8B8] text-[#181A17]'
                      }`}
                    >
                      {lesson.creator.is_following ? (
                        <>
                          <UserCheck className="h-3 w-3" /> Following
                        </>
                      ) : (
                        <>
                          <UserPlus className="h-3 w-3" /> Follow
                        </>
                      )}
                    </button>
                  </div>

                  <h2 className="line-clamp-2 text-lg font-extrabold leading-snug">{lesson.title}</h2>

                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-black/50 px-2.5 py-1 font-mono text-xs font-semibold backdrop-blur-md">
                      <Eye className="h-3.5 w-3.5 text-[#CAD8B8]" />
                      {formatCompactCount(lesson.view_count)} views
                    </span>

                    <button
                      type="button"
                      onClick={() => onOpenDetails(lesson)}
                      className="inline-flex items-center gap-1 rounded-full border border-white/25 bg-white/15 px-3 py-1 text-xs font-bold backdrop-blur-md"
                    >
                      <ChevronUp className="h-3.5 w-3.5" />
                      Hold & slide up for lesson
                    </button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
