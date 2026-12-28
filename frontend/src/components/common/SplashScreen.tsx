import { useEffect, useState } from 'react'
import { SpiralBinding } from '../layout/SpiralBinding'

export function SplashScreen({ onDone }: { onDone: () => void }) {
  const [fading, setFading] = useState(false)

  useEffect(() => {
    const fadeTimer = window.setTimeout(() => setFading(true), 850)
    const doneTimer = window.setTimeout(() => onDone(), 1150)
    return () => {
      window.clearTimeout(fadeTimer)
      window.clearTimeout(doneTimer)
    }
  }, [onDone])

  return (
    <div
      className={`fixed inset-0 z-[100] flex items-center justify-center bg-[#121211] transition-opacity duration-300 ${
        fading ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
    >
      <div className="notebook-paper relative flex h-full w-full max-w-[430px] flex-col border-x border-[#2A2A27] shadow-[0_0_50px_rgba(0,0,0,0.65)]">
        <SpiralBinding />
        <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
          <div className="glass-card relative mb-6 flex h-24 w-24 items-center justify-center rounded-[26px]">
            <img src="/icon.svg" alt="Curio" className="h-16 w-16 rounded-2xl" />
          </div>

          <span className="mb-2 rounded-full border border-[#D6CFC0] bg-[#FACC15]/30 px-3 py-0.5 font-mono text-[11px] font-semibold uppercase tracking-widest dark:border-[#2F323C] dark:bg-[#FACC15]/20 dark:text-[#FACC15]">
            Dot Notebook • Vol. 01
          </span>

          <h1 className="text-[44px] font-extrabold tracking-tight">
            Curio<span className="text-[#1D4ED8] dark:text-[#FACC15]">.</span>
          </h1>
          <p className="text-muted mt-1.5 font-serif text-xl italic">
            Explore things that interest you.
          </p>

          <div className="mt-10 h-1.5 w-32 overflow-hidden rounded-full bg-[#D6CFC0] dark:bg-[#2F323C]">
            <div className="h-full w-2/3 animate-pulse rounded-full bg-[#FACC15]" />
          </div>
        </div>
      </div>
    </div>
  )
}
