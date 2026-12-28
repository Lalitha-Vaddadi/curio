/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        cover: {
          DEFAULT: '#121211',
        },
        paper: {
          DEFAULT: '#FAF7F0',
          card: '#FFFEFA',
          border: '#D6CFC0',
          dark: '#141517',
          darkCard: '#1D1F24',
          darkBorder: '#2F323C',
        },
        ink: {
          DEFAULT: '#141413',
          muted: '#545149',
          dark: '#F5F2EA',
          darkMuted: '#A8A49B',
        },
        highlighter: {
          DEFAULT: '#FACC15',
          bright: '#FDE047',
        },
        cobalt: {
          DEFAULT: '#1D4ED8',
          hover: '#2563EB',
          light: '#60A5FA',
        },
        vermilion: {
          DEFAULT: '#DC2626',
          light: '#F87171',
        },
        emeraldPen: {
          DEFAULT: '#15803D',
          light: '#4ADE80',
        },
        terracotta: {
          DEFAULT: '#EA580C',
          light: '#FB923C',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', '-apple-system', 'sans-serif'],
        serif: ['"Instrument Serif"', 'Georgia', 'serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
    },
  },
  plugins: [],
}
