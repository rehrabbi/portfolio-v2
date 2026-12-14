import { describe, expect, test } from 'vitest'
import { CUE_GAP_MS, CUES, SOUND_LEAD_MS, STORAGE_KEY } from '../src/scripts/sound/cues'
import {
  type AudioContextLike,
  createSoundEngine,
  type SoundDeps,
} from '../src/scripts/sound/engine'

function makeHarness(opts: { stored?: string | null; state?: string } = {}) {
  const starts: string[] = []
  const resumes: number[] = []
  const stored: Record<string, string> = {}
  if (opts.stored != null) stored[STORAGE_KEY] = opts.stored
  const scheduled: Array<{ fn: () => void; ms: number }> = []
  let clock = 0
  let created = 0
  const noop = () => {}
  const ctx = {
    currentTime: 0,
    state: opts.state ?? 'running',
    resume() {
      resumes.push(1)
      return Promise.resolve()
    },
    createOscillator() {
      const osc = {
        type: 'sine',
        frequency: {
          setValueAtTime: noop,
          exponentialRampToValueAtTime: noop,
        },
        connect: noop,
        start() {
          starts.push(osc.type)
        },
        stop: noop,
      }
      return osc
    },
    createGain() {
      return {
        gain: { setValueAtTime: noop, exponentialRampToValueAtTime: noop },
        connect: noop,
      }
    },
    destination: {},
  } as unknown as AudioContextLike
  const deps: SoundDeps = {
    storage: {
      getItem: (k) => stored[k] ?? null,
      setItem: (k, v) => {
        stored[k] = v
      },
    },
    createContext: () => {
      created++
      return ctx
    },
    now: () => clock,
    schedule: (fn, ms) => {
      scheduled.push({ fn, ms })
    },
  }
  return {
    deps,
    starts,
    resumes,
    stored,
    scheduled,
    ctx,
    created: () => created,
    setClock: (t: number) => {
      clock = t
    },
  }
}

describe('sound engine', () => {
  test('starts off and creates no audio context', () => {
    const h = makeHarness()
    const engine = createSoundEngine(h.deps)
    engine.play('tick')
    expect(engine.enabled).toBe(false)
    expect(h.created()).toBe(0)
    expect(h.starts).toHaveLength(0)
  })

  test('reads a remembered choice', () => {
    const h = makeHarness({ stored: 'on' })
    const engine = createSoundEngine(h.deps)
    expect(engine.enabled).toBe(true)
    expect(h.created()).toBe(0)
    engine.play('tick')
    expect(h.created()).toBe(1)
    expect(h.starts).toEqual([CUES.tick.wave])
  })

  test('creates the context only when turned on', () => {
    const h = makeHarness()
    const engine = createSoundEngine(h.deps)
    engine.setEnabled(true)
    expect(h.created()).toBe(1)
    expect(h.stored[STORAGE_KEY]).toBe('on')
    engine.setEnabled(false)
    engine.setEnabled(true)
    expect(h.created()).toBe(1)
    expect(h.stored[STORAGE_KEY]).toBe('on')
  })

  test('remembers off', () => {
    const h = makeHarness({ stored: 'on' })
    const engine = createSoundEngine(h.deps)
    engine.setEnabled(false)
    expect(engine.enabled).toBe(false)
    expect(h.stored[STORAGE_KEY]).toBe('off')
  })

  test('plays a cue when on', () => {
    const h = makeHarness()
    const engine = createSoundEngine(h.deps)
    engine.setEnabled(true)
    engine.play('tick')
    expect(h.starts).toEqual([CUES.tick.wave])
  })

  test('does not play after being turned off', () => {
    const h = makeHarness()
    const engine = createSoundEngine(h.deps)
    engine.setEnabled(true)
    engine.setEnabled(false)
    engine.play('pop')
    expect(h.starts).toHaveLength(0)
  })

  test('throttles a repeated cue', () => {
    const h = makeHarness()
    const engine = createSoundEngine(h.deps)
    engine.setEnabled(true)
    h.setClock(0)
    engine.play('tick')
    h.setClock(40)
    engine.play('tick')
    expect(h.starts).toHaveLength(1)
    h.setClock(CUE_GAP_MS + 10)
    engine.play('tick')
    expect(h.starts).toHaveLength(2)
  })

  test('resumes a suspended context on play', () => {
    const h = makeHarness({ stored: 'on', state: 'suspended' })
    const engine = createSoundEngine(h.deps)
    engine.play('pop')
    expect(h.resumes).toHaveLength(1)
  })

  test('runs the visual after the lead when on', () => {
    const h = makeHarness()
    const engine = createSoundEngine(h.deps)
    engine.setEnabled(true)
    let ran = 0
    engine.withCue('pop', () => {
      ran++
    })
    expect(ran).toBe(0)
    expect(h.scheduled).toHaveLength(1)
    expect(h.scheduled[0]?.ms).toBe(SOUND_LEAD_MS)
    h.scheduled[0]?.fn()
    expect(ran).toBe(1)
    expect(h.starts).toEqual([CUES.pop.wave])
  })

  test('runs the visual at once when off', () => {
    const h = makeHarness()
    const engine = createSoundEngine(h.deps)
    let ran = 0
    engine.withCue('pop', () => {
      ran++
    })
    expect(ran).toBe(1)
    expect(h.scheduled).toHaveLength(0)
    expect(h.starts).toHaveLength(0)
  })

  test('survives a missing AudioContext', () => {
    const h = makeHarness()
    const engine = createSoundEngine({ ...h.deps, createContext: null })
    expect(() => {
      engine.setEnabled(true)
      engine.play('tick')
    }).not.toThrow()
  })

  test('survives a throwing AudioContext and does not retry', () => {
    const h = makeHarness()
    let attempts = 0
    const engine = createSoundEngine({
      ...h.deps,
      createContext: () => {
        attempts++
        throw new Error('blocked')
      },
    })
    expect(() => {
      engine.setEnabled(true)
      h.setClock(0)
      engine.play('tick')
      h.setClock(500)
      engine.play('tick')
      engine.unlock()
    }).not.toThrow()
    expect(attempts).toBe(1)
  })

  test('survives storage that throws', () => {
    const h = makeHarness()
    const boom = () => {
      throw new Error('denied')
    }
    const engine = createSoundEngine({
      ...h.deps,
      storage: { getItem: boom, setItem: boom },
    })
    expect(engine.enabled).toBe(false)
    expect(() => engine.setEnabled(true)).not.toThrow()
    expect(engine.enabled).toBe(true)
  })

  test('works with no storage at all', () => {
    const h = makeHarness()
    const engine = createSoundEngine({ ...h.deps, storage: null })
    expect(engine.enabled).toBe(false)
    engine.setEnabled(true)
    expect(engine.enabled).toBe(true)
  })

  test('unlock does nothing when off', () => {
    const h = makeHarness()
    const engine = createSoundEngine(h.deps)
    engine.unlock()
    expect(h.created()).toBe(0)
    expect(h.resumes).toHaveLength(0)
  })

  test('unlock resumes a suspended context when on', () => {
    const h = makeHarness({ stored: 'on', state: 'suspended' })
    const engine = createSoundEngine(h.deps)
    expect(h.created()).toBe(0)
    engine.unlock()
    expect(h.created()).toBe(1)
    expect(h.resumes).toHaveLength(1)
  })
})
