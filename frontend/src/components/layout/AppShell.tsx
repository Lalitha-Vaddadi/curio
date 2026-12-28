import React, { useEffect, useState } from 'react'
import { NavLink } from 'react-router-dom'
import { Bookmark, Compass, Download, Timer, User, Users, X } from 'lucide-react'
import { useTheme } from '../../context/ThemeContext'
import { OfflineBanner } from '../common/States'
import { SpiralBinding } from './SpiralBinding'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

export interface NavDestination {
  id: string
  label: string
  to: string
  icon: React.ComponentType<{ className?: string }>
  enabled: boolean
}

export const PRIMARY_NAV_ITEMS: NavDestination[] = [
  { id: 'discover', label: 'Discover', to: '/', icon: Compass, enabled: true },
  { id: 'library', label: 'Library', to: '/library', icon: Bookmark, enabled: true },
  { id: 'focus', label: 'Focus', to: '/focus', icon: Timer, enabled: true },
  { id: 'community', label: 'Community', to: '/community', icon: Users, enabled: true },
  { id: 'profile', label: 'Profile', to: '/profile', icon: User, enabled: true },
]

export function AppShell({ children }: { children: React.ReactNode }) {
  const { dark } = useTheme()
  const [online, setOnline] = useState<boolean>(() => navigator.onLine)
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null)
  const [dismissInstall, setDismissInstall] = useState(false)

  useEffect(() => {
    const onOnline = () => setOnline(true)
    const onOffline = () => setOnline(false)
    const onInstallPrompt = (e: Event) => {
      e.preventDefault()
      setInstallPrompt(e as BeforeInstallPromptEvent)
    }
    window.addEventListener('online', onOnline)
    window.addEventListener('offline', onOffline)
    window.addEventListener('beforeinstallprompt', onInstallPrompt)
    return () => {
      window.removeEventListener('online', onOnline)
      window.removeEventListener('offline', onOffline)
      window.removeEventListener('beforeinstallprompt', onInstallPrompt)
    }
  }, [])

  const handleInstallClick = async () => {
    if (!installPrompt) return
    await installPrompt.prompt()
    await installPrompt.userChoice
    setInstallPrompt(null)
  }

  const visibleNav = PRIMARY_NAV_ITEMS.filter((item) => item.enabled)

  return (
    <div className="min-h-screen w-full bg-[#121211]">
      {/* Mobile-first Pixel 7 optimized Dot Notebook frame (412px native, centered up to 430px) */}
      <div
        className={`notebook-paper relative mx-auto flex min-h-screen w-full max-w-[430px] flex-col overflow-x-hidden shadow-[0_0_50px_rgba(0,0,0,0.65)] ${
          dark ? 'border-x border-[#262830]' : 'border-x border-[#2A2A27]'
        }`}
      >
        <SpiralBinding />
        <OfflineBanner online={online} />

        {installPrompt && !dismissInstall && (
          <div className="glass-card mx-4 mt-2 flex items-center justify-between gap-2 rounded-2xl border-[#FACC15] px-3.5 py-2.5 text-xs">
            <div className="flex items-center gap-2">
              <img src="/icon.svg" alt="Curio" className="h-6 w-6 rounded-lg" />
              <span className="font-bold">Install Curio notebook</span>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => void handleInstallClick()}
                className="btn-highlighter inline-flex items-center gap-1 rounded-full px-3 py-1 font-extrabold"
              >
                <Download className="h-3 w-3" /> Install
              </button>
              <button
                type="button"
                onClick={() => setDismissInstall(true)}
                aria-label="Dismiss install banner"
                className="p-1 opacity-55 hover:opacity-100"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}

        <main className="flex-1 px-4 pb-28 pt-2">{children}</main>

        {/* Floating Stationery Pill Bottom Navigation */}
        <nav
          aria-label="Primary mobile navigation"
          className="fixed bottom-4 left-1/2 z-30 w-[calc(100%-2rem)] max-w-[398px] -translate-x-1/2"
        >
          <div
            className={`flex items-center justify-between rounded-full border p-1.5 backdrop-blur-xl ${
              dark
                ? 'border-[#2F323C] bg-[#1D1F24]/95 shadow-[0_12px_36px_rgba(0,0,0,0.65)]'
                : 'border-[#D6CFC0] bg-[#FFFEFA]/95 shadow-[0_8px_28px_rgba(18,18,17,0.18)]'
            }`}
          >
            {visibleNav.map((item) => {
              const Icon = item.icon
              return (
                <NavLink
                  key={item.id}
                  to={item.to}
                  end={item.to === '/'}
                  aria-label={item.label}
                  className={({ isActive }) =>
                    `flex h-12 w-12 items-center justify-center rounded-full transition-all duration-200 ${
                      isActive
                        ? 'scale-105 border border-[#141413]/20 bg-[#FACC15] text-[#141413] shadow-sm'
                        : dark
                        ? 'text-[#A8A49B] hover:bg-white/10 hover:text-[#F5F2EA]'
                        : 'text-[#545149] hover:bg-black/5 hover:text-[#141413]'
                    }`
                  }
                >
                  <Icon className="h-5 w-5" />
                </NavLink>
              )
            })}
          </div>
        </nav>
      </div>
    </div>
  )
}
