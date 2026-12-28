export interface LessonPalette {
  cardBg: string
  thumbBg: string
  badgeBg: string
  accentHex: string
}

const FORMAT_PALETTES: Record<string, LessonPalette> = {
  animated: {
    cardBg: 'from-[#1D4ED8] via-[#1E40AF] to-[#0F172A]',
    thumbBg: 'from-[#2563EB] via-[#1D4ED8] to-[#1E293B]',
    badgeBg: 'bg-white/20 text-white',
    accentHex: '#2563EB',
  },
  interactive: {
    cardBg: 'from-[#15803D] via-[#166534] to-[#052E16]',
    thumbBg: 'from-[#16A34A] via-[#15803D] to-[#14532D]',
    badgeBg: 'bg-white/20 text-white',
    accentHex: '#15803D',
  },
  diagram: {
    cardBg: 'from-[#334155] via-[#1E293B] to-[#0F172A]',
    thumbBg: 'from-[#475569] via-[#334155] to-[#1E293B]',
    badgeBg: 'bg-white/20 text-white',
    accentHex: '#FACC15',
  },
  short_video: {
    cardBg: 'from-[#EA580C] via-[#C2410C] to-[#431407]',
    thumbBg: 'from-[#F97316] via-[#EA580C] to-[#9A3412]',
    badgeBg: 'bg-white/20 text-white',
    accentHex: '#EA580C',
  },
  text_visual: {
    cardBg: 'from-[#CA8A04] via-[#A16207] to-[#422006]',
    thumbBg: 'from-[#EAB308] via-[#CA8A04] to-[#854D0E]',
    badgeBg: 'bg-black/25 text-white',
    accentHex: '#FACC15',
  },
  audio: {
    cardBg: 'from-[#0F766E] via-[#115E59] to-[#042F2E]',
    thumbBg: 'from-[#14B8A6] via-[#0F766E] to-[#134E4A]',
    badgeBg: 'bg-black/25 text-white',
    accentHex: '#0F766E',
  },
}

export function getLessonPalette(format: string): LessonPalette {
  return FORMAT_PALETTES[format] || FORMAT_PALETTES.animated
}

// Tactile stationery manila & ink folder themes for Library
export interface FolderTheme {
  body: string
  tab: string
  text: string
  subtext: string
  badgeBg: string
}

export const FOLDER_THEMES: FolderTheme[] = [
  { body: '#FACC15', tab: '#EAB308', text: '#141413', subtext: 'rgba(20,20,19,0.7)', badgeBg: '#141413' },
  { body: '#2563EB', tab: '#1D4ED8', text: '#FFFFFF', subtext: 'rgba(255,255,255,0.82)', badgeBg: '#1E3A8A' },
  { body: '#EA580C', tab: '#C2410C', text: '#FFFFFF', subtext: 'rgba(255,255,255,0.85)', badgeBg: '#7C2D12' },
  { body: '#EDE7D9', tab: '#D6CFC0', text: '#141413', subtext: 'rgba(20,20,19,0.68)', badgeBg: '#141413' },
  { body: '#DC2626', tab: '#B91C1C', text: '#FFFFFF', subtext: 'rgba(255,255,255,0.85)', badgeBg: '#7F1D1D' },
  { body: '#15803D', tab: '#166534', text: '#FFFFFF', subtext: 'rgba(255,255,255,0.85)', badgeBg: '#14532D' },
]

export function getFolderTheme(index: number): FolderTheme {
  return FOLDER_THEMES[index % FOLDER_THEMES.length]
}

export function formatCompactCount(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}k`
  return String(n)
}
