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
          bg: '#080b10',
          panel: '#111722',
          border: '#263142',
          accent: '#55d6be',
          warm: '#f7b267'
        }
      }
    }
  },
  plugins: []
}

export default config
