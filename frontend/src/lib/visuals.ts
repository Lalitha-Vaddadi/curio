export interface LessonPalette {
  cardBg: string
  thumbBg: string
  badgeBg: string
  accentHex: string
}

// Calm muted matte & pastel tones aligned with Curio's dot-grid aesthetic
const FORMAT_PALETTES: Record<string, LessonPalette> = {
  animated: {
    cardBg: 'from-[#2A302B] to-[#1D211E]',
    thumbBg: 'from-[#343C35] to-[#212622]',
    badgeBg: 'bg-white/15 text-[#F3F1EB]',
    accentHex: '#CAD8B8',
  },
  interactive: {
    cardBg: 'from-[#272D34] to-[#1C2025]',
    thumbBg: 'from-[#323A43] to-[#20252B]',
    badgeBg: 'bg-white/15 text-[#F3F1EB]',
    accentHex: '#B8C7D8',
  },
  diagram: {
    cardBg: 'from-[#2D2B27] to-[#1F1E1B]',
    thumbBg: 'from-[#3B3832] to-[#25231F]',
    badgeBg: 'bg-white/15 text-[#F3F1EB]',
    accentHex: '#DDD2BD',
  },
  short_video: {
    cardBg: 'from-[#2F2826] to-[#201B19]',
    thumbBg: 'from-[#3E3431] to-[#27211F]',
    badgeBg: 'bg-white/15 text-[#F3F1EB]',
    accentHex: '#DEC2B6',
  },
  text_visual: {
    cardBg: 'from-[#2B2D28] to-[#1D1F1B]',
    thumbBg: 'from-[#383B33] to-[#23251F]',
    badgeBg: 'bg-white/15 text-[#F3F1EB]',
    accentHex: '#D1D8C5',
  },
  audio: {
    cardBg: 'from-[#252E2C] to-[#19201E]',
    thumbBg: 'from-[#2E3A37] to-[#1E2624]',
    badgeBg: 'bg-white/15 text-[#F3F1EB]',
    accentHex: '#B9D0CA',
  },
}

export function getLessonPalette(format: string): LessonPalette {
  return FORMAT_PALETTES[format] || FORMAT_PALETTES.animated
}

// Muted stationery folder colors
export interface FolderTheme {
  body: string
  tab: string
  text: string
  subtext: string
  badgeBg: string
}

export const FOLDER_THEMES: FolderTheme[] = [
  { body: '#E9DFC8', tab: '#D9CCA9', text: '#1C1B17', subtext: 'rgba(28,27,23,0.68)', badgeBg: '#3A372F' },
  { body: '#D2DFD0', tab: '#BACBB7', text: '#171E16', subtext: 'rgba(23,30,22,0.68)', badgeBg: '#2F3E2D' },
  { body: '#D4DEE9', tab: '#BAC9DA', text: '#171D24', subtext: 'rgba(23,29,36,0.68)', badgeBg: '#303F4E' },
  { body: '#E8D5CD', tab: '#D6BCB1', text: '#241A16', subtext: 'rgba(36,26,22,0.68)', badgeBg: '#4E362D' },
  { body: '#DFDAE7', tab: '#CBC4D8', text: '#1D1A24', subtext: 'rgba(29,26,36,0.68)', badgeBg: '#3E384D' },
  { body: '#D1E0DC', tab: '#B8CEC8', text: '#16211E', subtext: 'rgba(22,33,30,0.68)', badgeBg: '#2B423D' },
]

export function getFolderTheme(index: number): FolderTheme {
  return FOLDER_THEMES[index % FOLDER_THEMES.length]
}

export function formatCompactCount(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}k`
  return String(n)
}
