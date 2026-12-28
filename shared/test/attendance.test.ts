import assert from 'node:assert/strict'
import { test } from 'node:test'
import { isRoomCode, makeRoomCode, readRoomCode } from '../src/attendance.ts'
import { openChirper } from '../src/chirp.ts'
import { ALPHABET, codesIn, makeCode, readCode } from '../src/code.ts'

test('an attendance code can never be taken for a notice, or the other way round', () => {
  for (let i = 0; i < 2000; i++) {
    const room = makeRoomCode()
    assert.equal(room.length, 8)
    assert.equal(readRoomCode(room), room)
    assert.equal(readCode(room), null)
    assert.deepEqual(codesIn(`Attendance ${room} now`), [])
    assert.equal(readRoomCode(makeCode()), null)
    assert.ok(isRoomCode(room) && !isRoomCode(makeCode()))
  }
})

test('one or two wrong letters are always noticed', () => {
  for (let i = 0; i < 300; i++) {
    const code = [...makeRoomCode()]
    const places = [1 + Math.floor(Math.random() * 7), 1 + Math.floor(Math.random() * 7)]
    const wrong = [...code]
    for (const place of places) wrong[place] = ALPHABET[(ALPHABET.indexOf(code[place]) + 1 + Math.floor(Math.random() * 31)) % 32]
    if (wrong.join('') !== code.join('')) assert.equal(readRoomCode(wrong.join('')), null)
  }
})

test('nonsense is not a code', () => {
  for (const text of ['', 'U', 'UUUUUUUU', 'hello', 'U1234567890', '0'.repeat(8)]) assert.equal(readRoomCode(text), null)
})

test('an attendance chirp is heard back, high or normal', async () => {
  const chirper = await openChirper(48_000)
  for (const band of ['room', 'voice'] as const) {
    let heard = 0
    for (let i = 0; i < 10; i++) {
      const code = makeRoomCode()
      const sound = chirper.encode(code, band)
      assert.ok(sound.length / 48_000 < 2, 'a chirp is over long before the next one starts')
      const withSilence = new Float32Array(sound.length + 48_000)
      withSilence.set(sound, 2000)
      if (readRoomCode(chirper.hear(withSilence) ?? '') === code) heard++
    }
    assert.ok(heard >= 9, `${band}: heard only ${heard} of 10`)
  }
  chirper.close()
})
