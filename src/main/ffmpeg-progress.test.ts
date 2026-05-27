import { describe, expect, it } from 'vitest'
import {
  calculateFfmpegProgress,
  parseFfmpegDurationSeconds,
  parseFfmpegTimeSeconds
} from './ffmpeg-progress'

describe('ffmpeg progress helpers', () => {
  it('parses duration from FFmpeg stderr', () => {
    const stderr = 'Duration: 00:02:10.50, start: 0.000000, bitrate: 8500 kb/s'

    expect(parseFfmpegDurationSeconds(stderr)).toBe(130.5)
  })

  it('parses current encoded time from FFmpeg stderr', () => {
    const stderr = 'frame= 120 fps=0.0 q=28.0 size=1024kB time=00:01:05.25 bitrate=128.5kbits/s'

    expect(parseFfmpegTimeSeconds(stderr)).toBe(65.25)
  })

  it('calculates a clamped percent progress value', () => {
    expect(calculateFfmpegProgress(65.25, 130.5)).toBe(50)
    expect(calculateFfmpegProgress(140, 130.5)).toBe(100)
    expect(calculateFfmpegProgress(5, 0)).toBe(0)
  })
})
