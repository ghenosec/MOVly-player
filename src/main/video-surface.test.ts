import { describe, expect, it } from 'vitest'
import { calculateVideoSurfaceScreenBounds, normalizeVideoSurfaceBounds } from './video-surface'

describe('video surface geometry', () => {
  it('converts renderer-relative bounds to screen bounds for the native mpv host', () => {
    expect(
      calculateVideoSurfaceScreenBounds(
        { x: 100, y: 60, width: 1120, height: 720 },
        { x: 0.4, y: 64.2, width: 1073.7, height: 394.8 }
      )
    ).toEqual({ x: 100, y: 124, width: 1074, height: 395 })
  })

  it('hides the native mpv host for empty or invalid renderer bounds', () => {
    expect(normalizeVideoSurfaceBounds({ x: 0, y: 0, width: 0, height: 200 })).toBeNull()
    expect(normalizeVideoSurfaceBounds({ x: 0, y: 0, width: 320, height: -1 })).toBeNull()
  })
})
