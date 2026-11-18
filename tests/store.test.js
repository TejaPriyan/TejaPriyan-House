import { describe, it, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import { useStore, sfx } from '../src/store.js'

describe('store and audio helpers', () => {
  const originalAudioContext = globalThis.AudioContext

  afterEach(() => {
    useStore.getState().reset()
    if (useStore.getState().muted) useStore.getState().toggleMute()
    useStore.setState({ toast: null, banner: null })
    if (originalAudioContext === undefined) delete globalThis.AudioContext
    else globalThis.AudioContext = originalAudioContext
  })

  it('discover() cancels prior banner timeout on rapid discoveries', (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] })
    const store = useStore.getState()

    store.discover('beginning')
    assert.equal(useStore.getState().banner?.title, 'THE BEGINNING')

    t.mock.timers.tick(2000)
    store.discover('about')
    assert.equal(useStore.getState().banner?.title, 'ABOUT ME')

    // At 3500ms from first discovery (1500ms after second), second banner must still be visible
    t.mock.timers.tick(1500)
    assert.equal(useStore.getState().banner?.title, 'ABOUT ME')

    // Clears after full 3500ms from second discovery
    t.mock.timers.tick(2000)
    assert.equal(useStore.getState().banner, null)
  })

  it('sfx() resumes suspended AudioContext and ignores rejected resume()', async () => {
    let resumeCalls = 0
    class FakeAudioContext {
      constructor() {
        this.state = 'suspended'
        this.currentTime = 0
        this.destination = {}
      }
      resume() {
        resumeCalls++
        return Promise.reject(new Error('NotAllowedError'))
      }
      createOscillator() {
        return { type: 'square', frequency: { value: 0 }, connect() { return this }, start() {}, stop() {} }
      }
      createGain() {
        return { gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() { return this } }
      }
    }
    globalThis.AudioContext = FakeAudioContext

    sfx(440, 0.1)
    assert.equal(resumeCalls, 1)
    // Allow microtask queue to flush to verify no unhandledRejection occurs
    await new Promise((resolve) => setTimeout(resolve, 0))
  })
})
