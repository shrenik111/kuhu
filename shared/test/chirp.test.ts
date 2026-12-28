import assert from 'node:assert/strict'
import { test } from 'node:test'
import { noticeSound } from '../src/call.ts'
import { BLOCK, openChirper } from '../src/chirp.ts'
import { makeCode, readCode } from '../src/code.ts'
import { RINGS, STEPS, lineRadius, sealShape } from '../src/seal.ts'
import { tonesOf } from '../src/tones.ts'

/** Plays samples into a fresh listener in small pieces, the way a microphone does. */
async function hearBack(samples: Float32Array, rate: number): Promise<string | null> {
  const listener = await openChirper(rate)
  const before = 3000 + Math.floor(Math.random() * 4000)
  const sound = new Float32Array(before + samples.length + rate)
  sound.set(samples, before)
  let heard: string | null = null
  for (let at = 0; at < sound.length && !heard; at += BLOCK) {
    heard = listener.hear(sound.slice(at, at + BLOCK))
  }
  listener.close()
  return heard
}

// Laptops and phones record at different speeds, so each one has to work.
// About 1 clean chirp in 1,000 is missed, so one miss in ten is allowed here.
for (const band of ['voice', 'room'] as const) {
  for (const rate of [48_000, 44_100, 96_000]) {
    test(`${band} chirps are heard back at ${rate} samples a second`, async () => {
      const player = await openChirper(rate)
      let heard = 0
      for (let i = 0; i < 10; i++) {
        const code = makeCode()
        const read = readCode((await hearBack(player.encode(code, band), rate)) ?? '')
        // Not heard, or heard with a mistake that the check letters caught.
        if (read === null) continue
        assert.equal(read, code, 'a chirp is never heard as another code')
        heard++
      }
      player.close()
      assert.ok(heard >= 9, `heard only ${heard} of 10`)
    })
  }
}

test('the koel call in front does not stop the code from being heard', async () => {
  let heard = 0
  for (let i = 0; i < 20; i++) {
    const code = makeCode()
    const sound = await noticeSound(code, 48_000)
    assert.ok(sound.length / 48_000 < 2.6, 'the whole sound is short')
    assert.ok(sound.every((sample) => Math.abs(sample) <= 1), 'nothing is too loud')
    if (readCode((await hearBack(sound, 48_000)) ?? '') === code) heard++
  }
  assert.ok(heard >= 19, `heard only ${heard} of 20`)
})

test('the same code always gives the same 30 tones, and other codes give others', async () => {
  const seen = new Set<string>()
  for (let i = 0; i < 40; i++) {
    const code = makeCode()
    const tones = await tonesOf(code)
    assert.match(tones, /^[0-9a-f]{30}$/)
    assert.equal(tones.length, RINGS * STEPS)
    assert.equal(await tonesOf(code), tones)
    seen.add(tones)
  }
  assert.equal(seen.size, 40)
})

test('every line of a seal stays inside its edge', async () => {
  const shape = sealShape(await tonesOf(makeCode()))
  for (let ring = 0; ring < RINGS; ring++) {
    for (let step = 0; step < STEPS; step++) {
      for (let angle = 0; angle < 7; angle += 0.05) {
        const radius = lineRadius(shape, ring, step, angle)
        assert.ok(radius > 0 && radius <= 1, `ring ${ring} step ${step} reaches ${radius}`)
      }
    }
  }
})
