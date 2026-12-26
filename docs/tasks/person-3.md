# Person 3: what offices use

You build what the office writes and sees. You also run our sound tests, because everything depends on the sound working between real phones.

Tonight: [set up your laptop](setup.md). If you finish early, start step 1. Everything else is for Monday.

## Step 1. Hindi and Telugu for the hostel notice (push by 10:30 AM)

**File:** `server/src/sample/notices.ts`

Only the exam and bus notices have three languages. Add Hindi and Telugu to the hostel notice, whose id is `H8TK4W`. Copy the shape of the exam notice: `hi: { title: '...', body: '...' }` and `te: { title: '...', body: '...' }`, right after `en: { ... },`.

Paste this into ChatGPT or Claude:

```text
Translate this college notice into Hindi and Telugu. Use simple words that a
first-year student understands. Keep dates, times and block names exactly right.
Give it to me as: hi: { title: '...', body: '...' }, te: { title: '...', body: '...' },

title: No hot water in Block C on 5 January
body: The solar heater in Block C will be repaired on Tuesday, 5 January 2027, from
6 AM to 2 PM. There will be no hot water during this time. Block B bathrooms on the
ground floor will be open for Block C students.
```

**Then a person has to read it.** AI translations can be wrong. Ask someone who reads Hindi and someone who reads Telugu, and fix what they say. Please also ask them to check the exam and bus notices, which AI wrote too.

**Check it:** stop the site with Ctrl + C, then:

```bash
npm run reset
npm run dev
```

Open http://localhost:5173/n/H8TK4WA2. The language buttons appear when Person 2's work is merged. Until then, check that the page still opens.

**Push it:** follow "How to push" in [the plan](../PLAN.md), with the branch name `p3-hostel-languages`.

If you have time left, do the same for the hall ticket notice, `E5HT6V`.

## Step 2. Sound test on two real phones (push by 10:30 AM)

Person 1 sends you the live link. Open it on two phones and add `/sound-test` to the end of the address. The page tells you what to do.

Write every result into `docs/SOUND_TEST.md`, also the bad ones. **Tell Person 1 at once if the normal chirp gets less than 8 out of 10 in a quiet room.**

Branch name: `p3-sound-test`.

## After that

1. **Notice form in three languages (12 PM).** File: `web/src/pages/office/NoticeForm.tsx`. It works in English now. You add Hindi and Telugu, a letter counter, and mistakes shown next to the right box. Person 1 sends you the prompt.
2. **Withdraw and send-back forms (2:30 PM).** The server can already do both. The buttons are missing.
3. **QR code on the play page and more sound tests (5:30 PM).**
4. **Your part of the README and the video:** showing how an office posts a notice.

## Be ready to explain

- Why does each sample notice have a fixed id? So a chirp we recorded still works after the data is cleared.
- Why two people for every notice? One stolen account must not be enough to post a fake one.
- Why test with real phones? On a computer the sound is perfect. Real speakers and rooms are not, and we want honest numbers.
- Can't someone record the attendance chirp for a friend? Yes, but its code changes every few seconds, so the recording is too old when it arrives. Voice notes also lose the high sound.
