import { describe, expect, it } from 'vitest'
import { zoneCoversRange, zonesCoverRange } from '../../src/shared/temperature.js'

describe('temperature compatibility', () => {
  it('accepts a zone that exactly matches the required range', () => {
    expect(zoneCoversRange({ minTemp: -22, maxTemp: -18 }, { requiredMinTemp: -22, requiredMaxTemp: -18 })).toBe(true)
  })

  it('accepts a wider zone and rejects a narrower zone', () => {
    expect(zoneCoversRange({ minTemp: -25, maxTemp: -15 }, { requiredMinTemp: -22, requiredMaxTemp: -18 })).toBe(true)
    expect(zoneCoversRange({ minTemp: -20, maxTemp: -15 }, { requiredMinTemp: -22, requiredMaxTemp: -18 })).toBe(false)
  })

  it('rejects a zone that misses the upper bound or is reversed', () => {
    expect(zoneCoversRange({ minTemp: -25, maxTemp: -19 }, { requiredMinTemp: -22, requiredMaxTemp: -18 })).toBe(false)
    expect(zoneCoversRange({ minTemp: 2, maxTemp: 8 }, { requiredMinTemp: -22, requiredMaxTemp: -18 })).toBe(false)
  })

  it('matches when any truck zone covers the range', () => {
    expect(
      zonesCoverRange(
        [
          { minTemp: 2, maxTemp: 8 },
          { minTemp: -25, maxTemp: -15 },
        ],
        { requiredMinTemp: -22, requiredMaxTemp: -18 },
      ),
    ).toBe(true)
    expect(zonesCoverRange([{ minTemp: 2, maxTemp: 8 }], { requiredMinTemp: -22, requiredMaxTemp: -18 })).toBe(false)
  })
})
