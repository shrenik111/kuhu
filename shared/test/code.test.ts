import assert from 'node:assert/strict'
import { test } from 'node:test'
import { ALPHABET, CODE_LENGTH, codesIn, makeCode, readCode, showCode, withCheck } from '../src/code.ts'

test('a new code always passes its own check', () => {
  for (let i = 0; i < 2000; i++) {
    const code = makeCode()
    assert.equal(code.length, CODE_LENGTH)
    assert.equal(readCode(code), code)
  }
})

test('a typed code can have dashes, spaces, small letters and look-alikes', () => {
  const code = withCheck('10ABCD')
  assert.equal(readCode(showCode(code).toLowerCase()), code)
  assert.equal(readCode(` ${code} `), code)
  assert.equal(readCode(code.replace('1', 'l').replace('0', 'O')), code)
})

test('any one or two wrong letters are always caught', () => {
  const code = withCheck('K7QX2M')
  const letters = [...ALPHABET]
  for (let first = 0; first < code.length; first++) {
    for (let second = first; second < code.length; second++) {
      for (const a of letters) {
        for (const b of letters) {
          const damaged = [...code]
          damaged[first] = a
          damaged[second] = b
          const text = damaged.join('')
          if (text !== code) assert.equal(readCode(text), null, text)
        }
      }
    }
  }
})

test('swapping two letters is always caught', () => {
  for (let i = 0; i < 2000; i++) {
    const code = makeCode()
    for (let place = 0; place < code.length - 1; place++) {
      if (code[place] === code[place + 1]) continue
      const swapped = code.slice(0, place) + code[place + 1] + code[place] + code.slice(place + 2)
      assert.equal(readCode(swapped), null, `${code} and ${swapped}`)
    }
  }
})

test('other text is not a code', () => {
  for (const text of ['', 'HELLO', 'K7QX2MZZZ', '????????']) assert.equal(readCode(text), null)
})

test('codes are found inside messages and links', () => {
  const codes = (text: string) => codesIn(text).map((found) => found.code)
  assert.deepEqual(codes('Code K7QX-2MD5'), ['K7QX2MD5'])
  assert.deepEqual(codes('see https://kuhu.example/n/K7QX2MD5 or k7qx 2md5.'), ['K7QX2MD5', 'K7QX2MD5'])
  assert.deepEqual(codes('Pay 1000 2000 rupees to students before December'), [])
})
