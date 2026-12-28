import assert from 'node:assert/strict'
import { test } from 'node:test'
import { SAMPLE_NOTICES } from '../../server/src/sample/notices.ts'
import { withCheck } from '../src/code.ts'
import { asOneText, checkMessage, compare, saysTheSame, whatChanged, withoutGreetings, type Piece } from '../src/compare.ts'
import { findNotice } from '../src/find.ts'
import { LANGS, type PublicNotice } from '../src/types.ts'

function sample(id: string): PublicNotice {
  const { versions } = SAMPLE_NOTICES.find((notice) => notice.id === id)!
  const all = versions.map((text, i) => ({ number: i + 1, text, approvedAt: '' })).reverse()
  return { ...all[0], code: withCheck(id), tones: '', office: '', state: 'real', withdrawnAt: null, withdrawReason: null, earlier: all.slice(1) }
}

const exam = sample('K7QX2M')
const bus = sample('R4TB9C')
const examText = asOneText(exam.text.en)
const state = (message: string, notice = exam, lang: 'en' | 'hi' | 'te' = 'en') => checkMessage(message, notice, lang).state

test('a copy is the same, also with a greeting, stars and other spacing', () => {
  assert.equal(state(examText), 'same')
  assert.equal(state(exam.text.en.body), 'same')
  assert.equal(state(exam.text.en.title), 'same')
  assert.equal(state(`Good morning all 🙏\n\n*${exam.text.en.title}*\n\n${exam.text.en.body}\n\nPlease share 👍`), 'same')
  assert.equal(state(`[26/12, 9:14 pm] Ravi: ${exam.text.en.title}\n[26/12, 9:15 pm] Ravi: ${exam.text.en.body}`), 'same')
  assert.equal(state(examText.toUpperCase().replaceAll(' ', '  ')), 'same')
  assert.equal(state(asOneText(bus.text.en).replaceAll('5:30 PM', '5.30 pm').replace('4 January', '4th January'), bus), 'same')
})

test('a changed date, place or "not" is caught and shown', () => {
  assert.equal(state(examText.replaceAll('18 January', '25 January')), 'changed')
  assert.equal(state(examText.replace('12 noon', '1 PM')), 'changed')
  assert.equal(state(asOneText(bus.text.en).replace('will not run', 'will run'), bus), 'changed')

  const { pieces } = compare('exams start on 25 January, please come', 'Exams start on 18 January')
  assert.deepEqual(pieces, [
    { kind: 'same', text: 'Exams start on ' },
    { kind: 'wrong', text: '25 ' },
    { kind: 'right', text: '18 ' },
    { kind: 'same', text: 'January' },
  ])
})

test('it works in Hindi and Telugu, also with their own digits', () => {
  for (const lang of ['hi', 'te'] as const) {
    const text = asOneText(exam.text[lang]!)
    assert.equal(state(text, exam, lang), 'same')
    assert.equal(state(text.replaceAll('18', '20'), exam, lang), 'changed')
  }
  assert.equal(state(asOneText(exam.text.hi!).replaceAll('18', '१८'), exam, 'hi'), 'same')
  assert.equal(state(asOneText(exam.text.te!).replaceAll('18', '౧౮'), exam, 'te'), 'same')
})

test('an old copy is called old, not fake', () => {
  assert.equal(state(asOneText(exam.earlier[0].text.en)), 'old')
  assert.equal(state('mid semester exams second year start 11 january'), 'old')
})

test('anything added to a notice is reported, except greetings', () => {
  const paid = checkMessage(`${examText}\nPay Rs 500 to examcell@okbank before 15 January`, exam, 'en')
  assert.equal(paid.state, 'added')
  assert.deepEqual(paid.added, ['Pay Rs 500 to examcell@okbank before 15 January'])
  assert.equal(state(`${examText} Exams will be online.`), 'added')
  assert.equal(state(`This is fake!\n${examText}`), 'added')
  assert.equal(state(`Dear students, good morning\n${examText}\nPlease share with your friends`), 'same')
})

test('leaving out whole sentences is fine, but not half of one', () => {
  const [first, second] = bus.text.en.body.split('. ')
  assert.equal(state(`${first}.`, bus), 'same')
  assert.equal(state(second, bus), 'same')
  assert.equal(state(bus.text.en.title.replace('No 5:30', '5:30'), bus), 'changed')
  assert.equal(state(bus.text.en.body.replace(', because it is being repaired', ''), bus), 'changed')
  assert.equal(state(`${first}. Take an auto instead and pay the driver.`, bus), 'changed')
})

test('a few typed words are not called fake', () => {
  assert.equal(state('mid semester exams second year start 18 january'), 'about')
})

test('a real code on a different message is caught', () => {
  const fake = 'All students must pay the new development fee of 5000 rupees at the office counter before Friday evening. Code K7QX-2MD5'
  assert.equal(state(fake), 'other')
  assert.equal(state(`${examText}\nCode: K7QX-2MD5`), 'same')
})

// ---------- Every place in every sample notice ----------

const texts = SAMPLE_NOTICES.flatMap((notice) =>
  notice.versions.flatMap((version) => Object.values(version).map((text) => ({ id: notice.id, text: asOneText(text) }))),
)
/** Words that none of the notices use. */
const STRANGERS = ['99', 'never', 'Annexe', 'కాదు', 'शायद']

test('no single changed, dropped or added word ever passes as real', () => {
  for (const { id, text } of texts) {
    const words = text.split(' ')
    for (let at = 0; at < words.length; at++) {
      // Some places hold only a dash. Losing it changes nothing.
      if (!/[\p{L}\p{N}]/u.test(words[at])) continue
      const other = STRANGERS[at % STRANGERS.length]
      const edits = {
        swap: [...words.slice(0, at), other, ...words.slice(at + 1)],
        drop: [...words.slice(0, at), ...words.slice(at + 1)],
        add: [...words.slice(0, at), other, ...words.slice(at)],
      }
      for (const [kind, edit] of Object.entries(edits)) {
        const message = edit.join(' ')
        const { changed, added } = compare(message, text)
        assert.ok(changed || added.length > 0, `${kind} at ${at}: ${message}`)
        assert.equal(findNotice(message, texts).copy?.item.id, id, message)
      }
    }
  }
})

test('ordinary messages and made-up notices match nothing', () => {
  const messages = [
    'All exams are cancelled because of the cyclone. The college will be closed till 10 January. By order of the Principal.',
    'Students who paid the exam fee can get a refund of 2000 rupees. Fill the form before tonight.',
    'From Monday all students must wear formal shoes. Fine of 500 rupees for others.',
    'Bus pass price increased to 1500 rupees from next month. Pay at the transport office before Friday.',
    'bro are you coming to the canteen at 5',
    'happy new year to all of you and your families',
    'exam on Monday',
    'పరీక్షలు రద్దు అయ్యాయి, అందరికీ చెప్పండి',
  ]
  for (const message of messages) assert.equal(findNotice(message, texts).copy, null, message)
})

test('two copies of a rumour say the same, unless one word is different', () => {
  const rumour = 'Canteen lunch ends at 3 PM from Monday because the cook is ill. Bring your own lunch.'
  assert.equal(withoutGreetings(`Good morning all 🙏\n*${rumour}*\nPlease share`), rumour.slice(0, -1))
  assert.equal(withoutGreetings('Good morning all'), 'Good morning all')

  assert.ok(saysTheSame(`Dear students,\n${rumour}\nForwarded`, rumour))
  assert.ok(saysTheSame('canteen lunch ends at 3 pm from monday because the cook is ill', rumour))
  assert.ok(!saysTheSame(rumour.replace('3 PM', '4 PM'), rumour))
  assert.ok(!saysTheSame(rumour.replace('is ill', 'is not ill'), rumour))
  assert.ok(!saysTheSame(`${rumour} Pay 50 rupees to the canteen manager today.`, rumour))
  assert.ok(!saysTheSame('Bring lunch', rumour))
})

test('what the office changed is shown completely, also at the start and the end', () => {
  const without = (kind: Piece['kind'], pieces: Piece[]) => pieces.map((piece) => (piece.kind === kind ? '' : piece.text)).join('')
  const letters = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, '')
  const show = (pieces: Piece[]) => pieces.map(({ kind, text }) => (kind === 'wrong' ? `${/^\s/.test(text) ? ' ' : ''}[-${text.trim()}-] ` : kind === 'right' ? `[+${text.trim()}+] ` : text)).join('')

  const before = { title: 'Exams start on 4 January', body: 'Bring a pen. Room lists follow.' }
  assert.equal(show(whatChanged(before, { ...before, title: 'Exams start on 11 January' })), 'Exams start on [-4-] [+11+] January\nBring a pen. Room lists follow.')
  assert.equal(show(whatChanged({ ...before, title: 'Urgent: exams start on 4 January' }, before)), '[-Urgent-] Exams start on 4 January\nBring a pen. Room lists follow.')
  assert.equal(show(whatChanged({ ...before, body: `${before.body} No phones.` }, before)), 'Exams start on 4 January\nBring a pen. Room lists follow. [-No phones-] ')
  assert.equal(show(whatChanged({ ...before, title: 'Exams (4 papers) start' }, { ...before, title: 'Exams (5 papers) start' })), 'Exams ([-4-] [+5+] papers) start\nBring a pen. Room lists follow.')
  assert.deepEqual(whatChanged(before, before), [{ kind: 'same', text: asOneText(before) }])

  // Whatever changed: without the crossed-out words we read the new notice, and without the new words the old one.
  for (const lang of LANGS) {
    const texts = SAMPLE_NOTICES.flatMap(({ versions }) => versions.flatMap((version) => version[lang] ?? []))
    for (const old of texts) {
      for (const now of texts) {
        const pieces = whatChanged(old, now)
        assert.equal(without('wrong', pieces), asOneText(now))
        assert.equal(letters(without('right', pieces)), letters(asOneText(old)))
      }
    }
  }
})
