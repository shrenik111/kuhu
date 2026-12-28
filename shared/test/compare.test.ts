import assert from 'node:assert/strict'
import { test } from 'node:test'
import { SAMPLE_NOTICES } from '../../server/src/sample/notices.ts'
import { withCheck } from '../src/code.ts'
import { asOneText, checkMessage, compare, samePart, whatChanged, withoutGreetings, type Piece } from '../src/compare.ts'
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

test('emojis, a second language and the name of the office are no change', () => {
  // Many emojis have an invisible second part. It must not count as a word.
  for (const mark of ['⚠️', '❤️ ☀️', '✔️', '🙏🏽', '👩‍🎓👨‍🎓']) {
    assert.equal(state(`${mark} Dear students\n${exam.text.en.title} ${mark}\n${exam.text.en.body} ${mark}`), 'same', mark)
  }
  const { en, hi, te } = exam.text
  assert.equal(state(`${examText}\n\n${asOneText(hi!)}\n\n${asOneText(te!)}`), 'same')
  assert.equal(state(`${en.title}\n${hi!.title}\n\n${en.body}\n\n${hi!.body}`), 'same')
  assert.equal(state(`${asOneText(te!)}\n\n${examText}`, exam, 'te'), 'same')
  assert.equal(state(`${examText}\n\n${asOneText(hi!).replaceAll('18', '25')}`), 'added')
  assert.equal(state(`Exam Branch:\n${en.body}\n\nRegards,\nExam Branch`, { ...exam, office: 'Exam Branch' }), 'same')
})

test('a message is compared the way people see it', () => {
  // The hidden mark makes a phone show 18 as 81, although the message still carries 18.
  assert.equal(state(examText.replaceAll('18', '\u202e18\u202c')), 'changed')
  assert.equal(state(examText.replace('students', 'stu\u00addents').replace('18', '1\u200b8')), 'same')
})

test('a notice can start with a symbol, and we always show all of it', () => {
  const text = '“Kuhu Day” tickets are free for all students on 9 January!\n(Bring your ID card.) The gate opens at 5 PM.'
  const words = text.split(' ')
  for (let from = 0; from < words.length; from++) {
    for (let to = from + 1; to <= words.length; to++) {
      const { pieces } = compare(words.slice(from, to).join(' '), text)
      const shown = pieces.filter(({ kind }) => kind !== 'wrong').map((piece) => piece.text)
      if (shown.length > 0) assert.equal(shown.join(''), text)
    }
  }
})

test('anything added to a notice is reported, except greetings', () => {
  const paid = checkMessage(`${examText}\nPay Rs 500 to examcell@okbank before 15 January`, exam, 'en')
  assert.equal(paid.state, 'added')
  assert.deepEqual(paid.added, ['Pay Rs 500 to examcell@okbank before 15 January'])
  assert.equal(state(`${examText} Exams will be online.`), 'added')
  assert.equal(state(`This is fake!\n${examText}`), 'added')
  assert.equal(state(`Dear students, good morning\n${examText}\nPlease share with your friends`), 'same')
})

test('a sly sender does not get "real"', () => {
  const office = { ...exam, office: 'Exam Branch' }
  const hostel = asOneText(sample('H8TK4W').text.en)
  const lies: [message: string, notice?: PublicNotice, lang?: 'en' | 'hi'][] = [
    // Letters that are pictures, and signs that say no.
    [examText.replace('will start', 'will 🅽🅾🆃 start')],
    [examText.replace('will start', 'will 🇳 🇴 🇹 start')],
    [`${examText}\n🅴🆇🅰🅼🆂 🅲🅰🅽🅲🅴🅻🅻🅴🅳`],
    [`❌ ${examText}`],
    // WhatsApp shows this crossed out.
    [asOneText(bus.text.en).replace('will not run', 'will ~not~ run'), bus],
    // Harmless words that become a sentence, also with the name of the office.
    [`${examText}\nThe exam is in the evening.`, office],
    [`${examText}\nThis is to the evening batch. Morning batch: see the new notice.`, office],
    // Something else that looks like what WhatsApp or Kuhu add.
    [`[ALL EXAMS ARE CANCELLED] Stay at home, the reason: ${examText}`],
    [`${examText}\nhttps://pay-exam-fee.example/n/${exam.code}`],
    // Half a sentence, hidden behind a true text in another language.
    [`5:30 PM bus on Route 4 on Monday\n${asOneText(bus.text.hi!)}`, bus, 'hi'],
    // The same words, but the opposite.
    [hostel.replace('No hot water', 'No! Hot water'), sample('H8TK4W')],
    [hostel.replace('No hot water', 'No, hot water'), sample('H8TK4W')],
    // Hidden marks that make a phone show 81 instead of 18, or 81 where a computer could think it shows 18.
    [examText.replaceAll('18', '\u200f1\u200f8')],
    [examText.replaceAll('18', '\u202e\u206681\u2069\u202c')],
  ]
  for (const [message, notice = exam, lang = 'en'] of lies) {
    assert.match(checkMessage(message, notice, lang, 'https://kuhu.example').state, /added|changed/, message)
  }
})

test('an honest copy is not accused', () => {
  const { en, hi, te } = exam.text
  const hostel = sample('H8TK4W')
  const fees = (text: string): PublicNotice => ({ ...exam, text: { en: { title: 'Fee counter', body: text } }, earlier: [] })
  const copies: [message: string, notice?: PublicNotice][] = [
    // Phones and people write the same thing in other ways.
    [examText.replaceAll('January', 'Jan.')],
    [asOneText(hostel.text.en).replace('6 AM', '6 a.m.').replace('2 PM', '2 p.m.'), hostel],
    [asOneText(bus.text.en).replaceAll('5:30', '5: 30'), bus],
    ['Fee counter\nOpen from 10–4 on all days. The late fee is Rs. 500.', fees('Open from 10-4 on all days. The late fee is ₹500.')],
    // A saved chat, and all line breaks lost.
    [`26/12/26, 9:14 pm - +91 98765 43210: ${examText}`],
    [[en, hi!, te!].map(asOneText).join(' ').replaceAll('\n', ' ')],
    // What a class representative or a doubting student adds.
    [`Good evening guys, check this out, sharing from CR group\n${examText} 🇮🇳`],
    [`This is to inform all students that ${examText}`],
    [`Is this real?? ${examText}\nhttps://kuhu.example/n/${exam.code}`],
  ]
  for (const [message, notice = exam] of copies) assert.equal(checkMessage(message, notice, 'en', 'https://kuhu.example').state, 'same', message)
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

  assert.ok(samePart(`Dear students,\n${rumour}\nForwarded`, rumour))
  assert.ok(samePart('canteen lunch ends at 3 pm from monday because the cook is ill', rumour))
  assert.ok(!samePart(rumour.replace('3 PM', '4 PM'), rumour))
  assert.ok(!samePart(rumour.replace('is ill', 'is not ill'), rumour))
  const longer = `My senior sent this. ${rumour} Pay 50 rupees to the canteen manager today.`
  assert.equal(samePart(longer, rumour), null)
  assert.equal(samePart(longer, rumour, true), rumour.slice(0, -1))
  assert.equal(samePart(longer.replace('3 PM', '4 PM'), rumour, true), null)
  // What WhatsApp and a doubting student write around it.
  assert.ok(samePart(`[26/12, 9:14 pm] Ravi: ${rumour}`, rumour))
  assert.ok(samePart(`26/12/26, 9:14 pm - Prof. K. Rao: ${rumour}`, rumour))
  assert.ok(samePart(`Is this true??\n${rumour}`, rumour))
  assert.ok(!samePart('Bring lunch', rumour))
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
