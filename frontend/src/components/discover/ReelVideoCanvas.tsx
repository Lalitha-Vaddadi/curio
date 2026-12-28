import { useEffect, useRef, useState } from 'react'
import { Pause, Play, Volume2, VolumeX } from 'lucide-react'
import { isVideoUri, resolveMediaUrl } from '../../lib/api'
import type { LessonCard } from '../../types/api'

interface ReelVideoCanvasProps {
  lesson: LessonCard
  active: boolean
  compact?: boolean
}

const NOTEBOOK_CANVAS_BACKDROPS = [
  ['#242925', '#191C19'], // Sage Slate
  ['#1E2226', '#15171A'], // Deep Graphite
  ['#272521', '#1B1A17'], // Warm Espresso
  ['#22282B', '#171B1E'], // Muted Steel
]

export function ReelVideoCanvas({ lesson, active, compact = false }: ReelVideoCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const [paused, setPaused] = useState(false)
  const [muted, setMuted] = useState(true)
  const [progress, setProgress] = useState(0)
  const [videoFailed, setVideoFailed] = useState(false)

  const asset = lesson.assets[0]
  const rawUri = asset?.storage_uri || ''
  const resolvedUri = resolveMediaUrl(rawUri)
  const hasRealVideo = isVideoUri(rawUri) && !videoFailed
  const videoSrc = compact && resolvedUri && !resolvedUri.includes('#') ? `${resolvedUri}#t=0.1` : resolvedUri
  const meta = asset?.asset_metadata || {}

  useEffect(() => {
    setVideoFailed(false)
  }, [rawUri, lesson.id])

  const rawScenes: Array<{ time: string; caption: string }> =
    meta.scenes && meta.scenes.length > 0
      ? meta.scenes
      : [
          { time: '0:00', caption: lesson.title },
          { time: '0:15', caption: lesson.learning_objective || lesson.description },
          {
            time: '0:30',
            caption: lesson.concepts[0]?.key_takeaway || lesson.body_markdown.split('\n')[0]?.replace(/\*\*/g, '') || '',
          },
        ]

  useEffect(() => {
    const vid = videoRef.current
    if (!vid || !hasRealVideo) return
    if (active && !paused) {
      void vid.play().catch(() => {})
    } else {
      vid.pause()
    }
  }, [active, paused, hasRealVideo])

  useEffect(() => {
    if (hasRealVideo) return
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let rafId = 0
    const startTime = performance.now()
    let elapsedAtPause = 0

    const seedOffset = lesson.id.charCodeAt(0) + lesson.id.charCodeAt(lesson.id.length - 1)
    const [topColor, bottomColor] =
      NOTEBOOK_CANVAS_BACKDROPS[seedOffset % NOTEBOOK_CANVAS_BACKDROPS.length]

    const drawFrame = (now: number) => {
      const elapsed = paused || !active ? elapsedAtPause : (now - startTime) / 1000
      if (!paused && active) {
        elapsedAtPause = elapsed
      }
      const cycle = 15
      const t = elapsed % cycle
      if (active && !compact) {
        setProgress((t / cycle) * 100)
      }

      const w = canvas.width
      const h = canvas.height

      // Chalkboard / Blueprint gradient backdrop
      const bg = ctx.createLinearGradient(0, 0, w, h)
      bg.addColorStop(0, topColor)
      bg.addColorStop(1, bottomColor)
      ctx.fillStyle = bg
      ctx.fillRect(0, 0, w, h)

      // Crisp drafting dot-grid on canvas
      ctx.fillStyle = 'rgba(245, 242, 234, 0.14)'
      const step = compact ? 18 : 22
      for (let gx = step / 2; gx < w; gx += step) {
        for (let gy = step / 2; gy < h; gy += step) {
          ctx.beginPath()
          ctx.arc(gx, gy, 1, 0, Math.PI * 2)
          ctx.fill()
        }
      }

      // Subtle muted sage & slate ambient glow
      const lamp1 = ctx.createRadialGradient(w * 0.25, h * 0.2, 8, w * 0.25, h * 0.2, w * 0.55)
      lamp1.addColorStop(0, 'rgba(202, 216, 184, 0.14)')
      lamp1.addColorStop(1, 'rgba(0, 0, 0, 0)')
      ctx.fillStyle = lamp1
      ctx.fillRect(0, 0, w, h)

      const lamp2 = ctx.createRadialGradient(w * 0.8, h * 0.65, 8, w * 0.8, h * 0.65, w * 0.55)
      lamp2.addColorStop(0, 'rgba(180, 197, 216, 0.14)')
      lamp2.addColorStop(1, 'rgba(0, 0, 0, 0)')
      ctx.fillStyle = lamp2
      ctx.fillRect(0, 0, w, h)

      // Orbiting geometric compass arcs
      ctx.strokeStyle = 'rgba(202, 216, 184, 0.3)'
      ctx.lineWidth = 2
      ctx.beginPath()
      const cx = w / 2
      const cy = h * 0.42
      const ringR = Math.min(w, h) * (0.22 + 0.015 * Math.sin(elapsed * 2))
      ctx.arc(cx, cy, ringR, elapsed * 0.55, elapsed * 0.55 + Math.PI * 1.4)
      ctx.stroke()

      ctx.strokeStyle = 'rgba(180, 197, 216, 0.24)'
      ctx.lineWidth = 1.5
      ctx.beginPath()
      ctx.arc(cx, cy, ringR * 1.32, -elapsed * 0.4, -elapsed * 0.4 + Math.PI * 1.15)
      ctx.stroke()

      // Subtle dust particles
      for (let p = 0; p < 12; p++) {
        const px = ((w * ((p * 73) % 100)) / 100 + elapsed * (10 + (p % 5) * 3)) % w
        const py = (h * ((p * 41) % 100)) / 100 + Math.sin(elapsed * 1.4 + p) * 10
        ctx.fillStyle = p % 3 === 0 ? 'rgba(202, 216, 184, 0.45)' : 'rgba(245, 242, 234, 0.24)'
        ctx.beginPath()
        ctx.arc(px, py, (p % 2) + 1.4, 0, Math.PI * 2)
        ctx.fill()
      }

      if (!compact) {
        const sceneIdx = Math.min(rawScenes.length - 1, Math.floor((t / cycle) * rawScenes.length))
        const scene = rawScenes[sceneIdx]

        // Muted Sage Topic Pill
        ctx.fillStyle = '#CAD8B8'
        const pillText = lesson.topic_name.toUpperCase()
        ctx.font = '700 12px "JetBrains Mono", monospace'
        const pillW = ctx.measureText(pillText).width + 28
        const pillX = (w - pillW) / 2
        const pillY = cy - 72
        ctx.beginPath()
        ctx.roundRect(pillX, pillY, pillW, 28, 14)
        ctx.fill()

        ctx.fillStyle = '#181A17'
        ctx.textAlign = 'center'
        ctx.fillText(pillText, cx, pillY + 18)

        // Chalk-cream Kinetic Caption lines wrapped cleanly
        ctx.fillStyle = '#F5F2EA'
        ctx.font = '800 24px "Plus Jakarta Sans", sans-serif'
        const words = (scene?.caption || lesson.title).split(' ')
        const lines: string[] = []
        let curr = ''
        for (const word of words) {
          const test = curr ? `${curr} ${word}` : word
          if (ctx.measureText(test).width > w - 84) {
            lines.push(curr)
            curr = word
          } else {
            curr = test
          }
        }
        if (curr) lines.push(curr)

        const lineHeight = 32
        const startY = cy - ((lines.length - 1) * lineHeight) / 2 + 12
        lines.slice(0, 4).forEach((line, idx) => {
          ctx.fillText(line, cx, startY + idx * lineHeight)
        })
      }

      if (active && !paused) {
        rafId = requestAnimationFrame(drawFrame)
      }
    }

    rafId = requestAnimationFrame(drawFrame)
    return () => cancelAnimationFrame(rafId)
  }, [active, paused, hasRealVideo, compact, lesson.id, lesson.topic_name, lesson.title])

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#181A17]">
      {hasRealVideo ? (
        <video
          ref={videoRef}
          src={videoSrc}
          preload="metadata"
          playsInline
          autoPlay={active}
          loop
          muted={muted}
          onError={() => setVideoFailed(true)}
          onTimeUpdate={(e) => {
            const v = e.currentTarget
            if (v.duration) setProgress((v.currentTime / v.duration) * 100)
          }}
          className="h-full w-full object-cover"
        />
      ) : (
        <canvas
          ref={canvasRef}
          width={compact ? 260 : 420}
          height={compact ? 340 : 760}
          className="h-full w-full object-cover"
        />
      )}

      {!compact && (
        <>
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            aria-label={paused ? 'Play reel' : 'Pause reel'}
            className="absolute inset-0 z-10 flex items-center justify-center focus:outline-none"
          >
            {paused && (
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-md">
                <Play className="h-7 w-7 fill-current" />
              </div>
            )}
          </button>

          {hasRealVideo && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                setMuted((m) => !m)
              }}
              aria-label={muted ? 'Unmute video' : 'Mute video'}
              className="absolute right-4 top-16 z-30 flex h-10 w-10 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur-md"
            >
              {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>
          )}

          <div className="pointer-events-none absolute bottom-0 left-0 right-0 z-20 h-1 bg-white/20">
            <div
              className="h-full bg-[#CAD8B8] transition-[width] duration-150"
              style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
            />
          </div>
        </>
      )}

      {compact && (
        <div className="pointer-events-none absolute right-2.5 top-2.5 flex h-7 w-7 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur-md">
          {paused ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5 fill-current" />}
        </div>
      )}
    </div>
  )
}
