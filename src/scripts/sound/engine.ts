import { CUE_GAP_MS, CUES, type Cue, SOUND_LEAD_MS, STORAGE_KEY } from './cues'

export interface StorageLike {
  getItem(k: string): string | null
  setItem(k: string, v: string): void
}

export interface AudioContextLike {
  currentTime: number
  state: string
  resume(): Promise<void>
  createOscillator(): OscillatorNode
  createGain(): GainNode
  destination: AudioNode
}

export interface SoundDeps {
  storage: StorageLike | null
  createContext: (() => AudioContextLike) | null
  now: () => number
  schedule: (fn: () => void, ms: number) => void
}

export interface SoundEngine {
  readonly enabled: boolean
  setEnabled(on: boolean): void
  play(cue: Cue): void
  withCue(cue: Cue, visual: () => void): void
  unlock(): void
}

const FLOOR = 0.0001

export function createSoundEngine(deps: SoundDeps): SoundEngine {
  let enabled = false
  let ctx: AudioContextLike | null = null
  let contextFailed = false
  const lastPlayed: Partial<Record<Cue, number>> = {}

  try {
    enabled = deps.storage?.getItem(STORAGE_KEY) === 'on'
  } catch {
    enabled = false
  }

  // Created at most once. A missing or throwing constructor is remembered, never retried.
  function ensureContext(): AudioContextLike | null {
    if (ctx) return ctx
    if (contextFailed) return null
    if (!deps.createContext) {
      contextFailed = true
      return null
    }
    try {
      ctx = deps.createContext()
    } catch {
      contextFailed = true
      return null
    }
    return ctx
  }

  function ready(): AudioContextLike | null {
    const c = ensureContext()
    if (c && c.state === 'suspended') {
      try {
        c.resume().catch(() => {})
      } catch {
        // a context that cannot resume stays silent
      }
    }
    return c
  }

  function synth(c: AudioContextLike, cue: Cue): void {
    const spec = CUES[cue]
    const t = c.currentTime
    const end = t + spec.ms / 1000
    const osc = c.createOscillator()
    const amp = c.createGain()
    osc.type = spec.wave
    osc.frequency.setValueAtTime(spec.from, t)
    osc.frequency.exponentialRampToValueAtTime(spec.to, end)
    amp.gain.setValueAtTime(spec.gain, t)
    amp.gain.exponentialRampToValueAtTime(FLOOR, end)
    osc.connect(amp)
    amp.connect(c.destination)
    osc.start(t)
    osc.stop(end + 0.02)
  }

  function play(cue: Cue): void {
    if (!enabled) return
    const at = deps.now()
    const last = lastPlayed[cue]
    if (last !== undefined && at - last < CUE_GAP_MS) return
    const c = ready()
    if (!c) return
    lastPlayed[cue] = at
    try {
      synth(c, cue)
    } catch {
      // sound is decoration; never break the page
    }
  }

  return {
    get enabled() {
      return enabled
    },
    setEnabled(on) {
      enabled = on
      try {
        deps.storage?.setItem(STORAGE_KEY, on ? 'on' : 'off')
      } catch {
        // storage can be blocked; the choice still holds for this visit
      }
      if (on) ready()
    },
    play,
    withCue(cue, visual) {
      if (!enabled) {
        visual()
        return
      }
      play(cue)
      deps.schedule(visual, SOUND_LEAD_MS)
    },
    unlock() {
      if (enabled) ready()
    },
  }
}
