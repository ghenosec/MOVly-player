import type { Config } from 'tailwindcss'

const config: Config = {
  content: ['./src/renderer/**/*.{ts,tsx,html}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'Segoe UI', 'system-ui', 'sans-serif']
      },
      colors: {
        movly: {
          bg: 'rgb(var(--movly-bg) / <alpha-value>)',
          panel: 'rgb(var(--movly-panel) / <alpha-value>)',
          border: 'rgb(var(--movly-border) / <alpha-value>)',
          accent: 'rgb(var(--movly-accent) / <alpha-value>)',
          'accent-hover': 'rgb(var(--movly-accent-hover) / <alpha-value>)',
          blue: 'rgb(var(--movly-blue) / <alpha-value>)',
          violet: 'rgb(var(--movly-violet) / <alpha-value>)',
          warm: 'rgb(var(--movly-warm) / <alpha-value>)'
        }
      }
    }
  },
  plugins: []
}

export default config
