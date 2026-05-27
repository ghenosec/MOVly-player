import { describe, expect, it } from 'vitest'
import { formatPlaybackTime } from './time'

describe('formatPlaybackTime', () => {
  it('formats seconds as mm:ss for short videos', () => {
    expect(formatPlaybackTime(65)).toBe('01:05')
  })

  it('formats seconds as hh:mm:ss for long videos', () => {
    expect(formatPlaybackTime(3661)).toBe('01:01:01')
  })

  it('returns 00:00 for invalid values', () => {
    expect(formatPlaybackTime(Number.NaN)).toBe('00:00')
    expect(formatPlaybackTime(-2)).toBe('00:00')
  })
})
