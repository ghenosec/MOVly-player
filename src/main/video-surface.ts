import { BaseWindow, BrowserWindow, type Rectangle } from 'electron'
import type { VideoSurfaceBounds } from '../shared/types'
import { revealMpvChildWindow } from './win32-window'

export interface MpvVideoSurface {
  getNativeWindowHandle: () => Buffer
  hide: () => void
  show: () => void
}

export function normalizeVideoSurfaceBounds(bounds: VideoSurfaceBounds | null): Rectangle | null {
  if (!bounds) {
    return null
  }

  const values = [bounds.x, bounds.y, bounds.width, bounds.height]

  if (!values.every((value) => Number.isFinite(value))) {
    return null
  }

  const normalized = {
    x: Math.round(bounds.x),
    y: Math.round(bounds.y),
    width: Math.round(bounds.width),
    height: Math.round(bounds.height)
  }

  if (normalized.width <= 0 || normalized.height <= 0) {
    return null
  }

  return normalized
}

export function calculateVideoSurfaceScreenBounds(
  parentContentBounds: Rectangle,
  rendererBounds: VideoSurfaceBounds | null
): Rectangle | null {
  const normalized = normalizeVideoSurfaceBounds(rendererBounds)

  if (!normalized) {
    return null
  }

  return {
    x: parentContentBounds.x + normalized.x,
    y: parentContentBounds.y + normalized.y,
    width: normalized.width,
    height: normalized.height
  }
}

export class VideoSurfaceController implements MpvVideoSurface {
  private surface: BaseWindow | null = null
  private rendererBounds: VideoSurfaceBounds | null = null
  private revealTimer: NodeJS.Timeout | null = null
  private shouldShow = false

  private readonly syncSurface = (): void => {
    this.sync()
  }

  private readonly hideSurface = (): void => {
    if (this.surface && !this.surface.isDestroyed()) {
      this.surface.hide()
    }
  }

  constructor(private readonly parentWindow: BrowserWindow) {
    this.parentWindow.on('move', this.syncSurface)
    this.parentWindow.on('moved', this.syncSurface)
    this.parentWindow.on('resize', this.syncSurface)
    this.parentWindow.on('resized', this.syncSurface)
    this.parentWindow.on('maximize', this.syncSurface)
    this.parentWindow.on('unmaximize', this.syncSurface)
    this.parentWindow.on('enter-full-screen', this.syncSurface)
    this.parentWindow.on('leave-full-screen', this.syncSurface)
    this.parentWindow.on('restore', this.syncSurface)
    this.parentWindow.on('show', this.syncSurface)
    this.parentWindow.on('minimize', this.hideSurface)
    this.parentWindow.on('hide', this.hideSurface)
  }

  getNativeWindowHandle(): Buffer {
    return this.getOrCreateSurface().getNativeWindowHandle()
  }

  setRendererBounds(bounds: VideoSurfaceBounds | null): void {
    this.rendererBounds = normalizeVideoSurfaceBounds(bounds)
    this.sync()
  }

  show(): void {
    this.shouldShow = true
    this.sync()
  }

  hide(): void {
    this.shouldShow = false
    this.hideSurface()
  }

  destroy(): void {
    this.parentWindow.off('move', this.syncSurface)
    this.parentWindow.off('moved', this.syncSurface)
    this.parentWindow.off('resize', this.syncSurface)
    this.parentWindow.off('resized', this.syncSurface)
    this.parentWindow.off('maximize', this.syncSurface)
    this.parentWindow.off('unmaximize', this.syncSurface)
    this.parentWindow.off('enter-full-screen', this.syncSurface)
    this.parentWindow.off('leave-full-screen', this.syncSurface)
    this.parentWindow.off('restore', this.syncSurface)
    this.parentWindow.off('show', this.syncSurface)
    this.parentWindow.off('minimize', this.hideSurface)
    this.parentWindow.off('hide', this.hideSurface)
    this.clearRevealTimer()

    const surface = this.surface
    this.surface = null

    if (surface && !surface.isDestroyed()) {
      surface.destroy()
    }
  }

  private getOrCreateSurface(): BaseWindow {
    if (this.surface) {
      return this.surface
    }

    this.surface = new BaseWindow({
      parent: this.parentWindow,
      title: 'MOVly Player',
      frame: false,
      show: false,
      skipTaskbar: true,
      resizable: false,
      movable: false,
      minimizable: false,
      maximizable: false,
      closable: false,
      backgroundColor: '#000000'
    })
    this.hideContentView()
    this.sync()

    return this.surface
  }

  private clearRevealTimer(): void {
    if (this.revealTimer) {
      clearTimeout(this.revealTimer)
      this.revealTimer = null
    }
  }

  private scheduleRevealMpvChild(): void {
    this.clearRevealTimer()

    if (!this.surface || this.surface.isDestroyed()) {
      return
    }

    const handle = this.surface.getNativeWindowHandle()

    this.revealTimer = setTimeout(() => {
      this.revealTimer = null
      revealMpvChildWindow(handle)
    }, 50)
  }

  private hideContentView(): void {
    if (!this.surface || this.surface.isDestroyed()) {
      return
    }

    const contentView = this.surface.getContentView()
    contentView.setVisible(false)
    contentView.setBounds({ x: -1, y: -1, width: 1, height: 1 })
  }

  private sync(): void {
    if (this.parentWindow.isDestroyed()) {
      this.hideSurface()
      return
    }

    if (this.surface?.isDestroyed()) {
      this.surface = null
      return
    }

    if (!this.surface || !this.shouldShow || !this.rendererBounds) {
      this.hideSurface()
      return
    }

    if (this.parentWindow.isMinimized() || !this.parentWindow.isVisible()) {
      this.hideSurface()
      return
    }

    const screenBounds = calculateVideoSurfaceScreenBounds(
      this.parentWindow.getContentBounds(),
      this.rendererBounds
    )

    if (!screenBounds) {
      this.hideSurface()
      return
    }

    this.surface.setBounds(screenBounds)
    this.hideContentView()
    this.surface.showInactive()
    this.scheduleRevealMpvChild()
  }
}
