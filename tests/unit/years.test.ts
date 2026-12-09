import { describe, expect, it } from 'vitest'
import { addYears, formatYear, parseYear, sliderToYear, toAstronomical, yearsBetween, yearToSlider, isValidYear } from '../../src/lib/years'

describe('BCE/CE year handling (no year 0)', () => {
  it('has no year zero when stepping across the boundary', () => {
    expect(addYears(-1, 1)).toBe(1)
    expect(addYears(1, -1)).toBe(-1)
    expect(addYears(-5, 10)).toBe(6)
    expect(addYears(5, -10)).toBe(-6)
    expect(addYears(-440, 0)).toBe(-440)
  })
  it('computes spans across the boundary correctly', () => {
    expect(yearsBetween(-1, 1)).toBe(1)           // 1 BCE -> 1 CE is one year
    expect(yearsBetween(-100, 100)).toBe(199)     // 100 BCE -> 100 CE
    expect(yearsBetween(1492, 1498)).toBe(6)
    expect(toAstronomical(-1)).toBe(0)
  })
  it('formats BCE and CE', () => {
    expect(formatYear(-440)).toBe('440 BCE')
    expect(formatYear(1492)).toBe('1492 CE')
    expect(formatYear(-1)).toBe('1 BCE')
    expect(formatYear(0)).toBe('—')
  })
  it('parses user input and rejects year 0', () => {
    expect(parseYear('440 BCE')).toBe(-440)
    expect(parseYear('44 bc')).toBe(-44)
    expect(parseYear('-440')).toBe(-440)
    expect(parseYear('1492')).toBe(1492)
    expect(parseYear('AD 1492')).toBe(1492)
    expect(parseYear('1492 CE')).toBe(1492)
    expect(parseYear('1', 'BCE')).toBe(-1)
    expect(parseYear('0')).toBeNull()
    expect(parseYear('0 BCE')).toBeNull()
    expect(parseYear('-12 BCE')).toBeNull()
    expect(parseYear('abc')).toBeNull()
    expect(parseYear('')).toBeNull()
    expect(isValidYear(0)).toBe(false)
  })
  it('maps slider positions to valid years only', () => {
    for (let i = 0; i <= 1000; i++) expect(sliderToYear(i / 1000)).not.toBe(0)
    expect(sliderToYear(0)).toBe(-3000)
    expect(sliderToYear(1)).toBe(2026)
    const y = 1492
    expect(sliderToYear(yearToSlider(y))).toBe(y)
    expect(sliderToYear(yearToSlider(-440))).toBe(-440)
  })
})
