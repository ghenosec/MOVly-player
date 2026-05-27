/// <reference types="vite/client" />

import type { MovlyApi } from '../shared/types'

declare global {
  interface Window {
    movly: MovlyApi
  }
}

export {}
