import { describe, expect, test } from 'vitest'
import { formatLrc, parseLrc } from './lrc'

describe('parseLrc', () => {
  test('parses timestamps and text', () => {
    const result = parseLrc('[00:18.40]Первая фраза\n[00:22.10]Вторая фраза')

    expect(result.cues).toEqual([
      { start: 18.4, text: 'Первая фраза' },
      { start: 22.1, text: 'Вторая фраза' }
    ])
    expect(result.errors).toEqual([])
  })

  test('supports timestamps without a fraction and with milliseconds', () => {
    const result = parseLrc('[01:05]Раз\n[02:10.500]Два')
    expect(result.cues.map((cue) => cue.start)).toEqual([65, 130.5])
  })

  test('expands several tags on one line into several cues', () => {
    const result = parseLrc('[00:10.00][01:20.00]Припев')
    expect(result.cues).toEqual([
      { start: 10, text: 'Припев' },
      { start: 80, text: 'Припев' }
    ])
  })

  test('reads title and artist metadata', () => {
    const result = parseLrc('[ti:Клён]\n[ar:Синяя птица]\n[00:01.00]Раз')
    expect(result.title).toBe('Клён')
    expect(result.artist).toBe('Синяя птица')
  })

  test('applies a positive [offset:] by shifting cues earlier', () => {
    const result = parseLrc('[offset:500]\n[00:10.00]Раз')
    expect(result.cues[0].start).toBe(9.5)
  })

  test('never produces a negative start', () => {
    const result = parseLrc('[offset:20000]\n[00:10.00]Раз')
    expect(result.cues[0].start).toBe(0)
  })

  test('sorts cues and drops duplicate timestamps', () => {
    const result = parseLrc('[00:20.00]Два\n[00:10.00]Раз\n[00:20.00]Дубль')
    expect(result.cues).toEqual([
      { start: 10, text: 'Раз' },
      { start: 20, text: 'Два' }
    ])
  })

  test('skips a stamp without text as an instrumental gap', () => {
    const result = parseLrc('[00:10.00]Раз\n[00:30.00]')
    expect(result.cues).toHaveLength(1)
    expect(result.errors).toEqual([])
  })

  test('reports lines without a timestamp but keeps the good ones', () => {
    const result = parseLrc('просто текст\n[00:10.00]Раз')
    expect(result.cues).toHaveLength(1)
    expect(result.errors[0]).toContain('Строка 1')
  })

  test('reports empty input', () => {
    expect(parseLrc('   ').cues).toEqual([])
    expect(parseLrc('   ').errors).toHaveLength(1)
  })

  test('reports input that has no usable lines at all', () => {
    const result = parseLrc('раз\nдва')
    expect(result.cues).toEqual([])
    expect(result.errors.at(-1)).toContain('Не нашлось')
  })
})

describe('formatLrc', () => {
  test('renders cues back as LRC', () => {
    expect(formatLrc([{ start: 78.4, text: 'Раз' }])).toBe('[01:18.40]Раз')
  })

  test('round-trips through parseLrc', () => {
    const cues = [
      { start: 8, text: 'Раз' },
      { start: 13.2, text: 'Два' }
    ]
    expect(parseLrc(formatLrc(cues)).cues).toEqual(cues)
  })

  test('marks the line after a blank line or an empty stamp as a new stanza', () => {
    const { cues } = parseLrc('[00:01]А\n[00:02]Б\n\n[00:03]В\n[00:04]\n[00:05]Г')
    expect(cues.map((cue) => Boolean(cue.breakBefore))).toEqual([
      false,
      false,
      true,
      true
    ])
  })

  test('keeps stanza breaks through a format and parse round trip', () => {
    const { cues } = parseLrc('[00:01]А\n\n[00:03]Б')
    expect(parseLrc(formatLrc(cues)).cues).toEqual(cues)
  })
})
