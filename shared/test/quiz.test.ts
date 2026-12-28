import assert from 'node:assert/strict'
import { test } from 'node:test'
import { isRoomCode, makeRoomCode, readRoomCode } from '../src/attendance.ts'
import { openChirper } from '../src/chirp.ts'
import { codesIn, makeCode, readCode } from '../src/code.ts'
import { isQuizCode, lock, makeQuizCode, readQuizCode, unlock } from '../src/quiz.ts'

const QUESTIONS = [
  { text: 'What comes out of a stack first?', options: ['The last one in', 'The first one in'] },
  { text: 'స్టాక్ అంటే ఏమిటి? ₹5', options: ['हाँ', 'नहीं', '🙂'] },
]

test('codes of quizzes, notices and attendance are never mixed up', () => {
  for (let i = 0; i < 2000; i++) {
    const quiz = makeQuizCode()
    assert.equal(quiz.length, 8)
    assert.equal(readQuizCode(quiz), quiz)
    assert.equal(readCode(quiz), null)
    assert.equal(readRoomCode(quiz), null)
    assert.deepEqual(codesIn(`The code is ${quiz} now`), [])
    assert.equal(readQuizCode(makeCode()), null)
    assert.equal(readQuizCode(makeRoomCode()), null)
    assert.ok(isQuizCode(quiz) && !isRoomCode(quiz) && !isQuizCode(makeCode()) && !isQuizCode(makeRoomCode()))
  }
})

test('a typed code may have small letters, spaces, dashes and look-alikes', () => {
  assert.equal(readQuizCode(' qu1o-k3xd '), 'QU10K3XD')
  assert.equal(readQuizCode('QUlO K3XD'), 'QU10K3XD')
  for (const text of ['', 'QU', 'QU12345', 'QU1234567', 'QU12345U', 'quiz', 'K7QX2MD5']) assert.equal(readQuizCode(text), null)
})

test('the questions open with their code, and only with that one', async () => {
  const code = makeQuizCode()
  const locked = await lock(QUESTIONS, code)
  assert.deepEqual(await unlock(locked, code), QUESTIONS)
  assert.equal(await unlock(locked, makeQuizCode()), null)
  // Nothing of the questions can be read in what a phone gets.
  assert.ok(!atob(locked.data).includes('stack'))
})

test('locked questions that somebody changed do not open', async () => {
  const code = makeQuizCode()
  const locked = await lock(QUESTIONS, code)
  const bytes = Uint8Array.from(atob(locked.data), (letter) => letter.charCodeAt(0))
  bytes[3] ^= 1
  assert.equal(await unlock({ ...locked, data: btoa(String.fromCharCode(...bytes)) }, code), null)
})

test('locking the same questions twice looks different every time', async () => {
  const code = makeQuizCode()
  const [one, two] = await Promise.all([lock(QUESTIONS, code), lock(QUESTIONS, code)])
  assert.notEqual(one.data, two.data)
  assert.notEqual(one.salt, two.salt)
})

test('the chirp of a quiz is heard back', async () => {
  const chirper = await openChirper(48_000)
  for (const band of ['voice', 'room'] as const) {
    for (let i = 0; i < 5; i++) {
      const code = makeQuizCode()
      const sound = chirper.encode(code, band)
      const heard = chirper.hear(Float32Array.from([...new Float32Array(4000), ...sound, ...new Float32Array(12_000)]))
      assert.equal(heard && readQuizCode(heard), code)
    }
  }
  chirper.close()
})
