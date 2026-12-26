# Person 2: what students see

You build what a student uses after hearing a chirp. Your files already exist and are nearly empty, so you cannot break the rest of the site.

Tonight: [set up your laptop](setup.md). If you finish early, start step 1. Everything else is for Monday.

## Step 1. Language switch (push by 10:00 AM)

**File:** `web/src/pages/notice/LanguageSwitch.tsx`
**What it does:** shows English, हिन्दी and తెలుగు above the notice. Tapping one changes the language.

Paste this into ChatGPT or Claude:

```text
I am a beginner. Help me write one React component in TypeScript with Tailwind CSS.
Give me the whole file first. Then explain it line by line in simple words.

File: web/src/pages/notice/LanguageSwitch.tsx

Keep this start exactly as it is:

import type { Lang } from '../../../../shared/src/types.ts'
// Lang is 'en' | 'hi' | 'te'

interface LanguageSwitchProps {
  /** The languages this notice was written in. English is always there. */
  available: Lang[]
  value: Lang
  onChange: (lang: Lang) => void
}

export function LanguageSwitch({ available, value, onChange }: LanguageSwitchProps) {

What it must do:
- If there is only one language in "available", return null.
- Otherwise show one button for each language in "available", in a row.
- The names on the buttons are: en = English, hi = हिन्दी, te = తెలుగు.
- Tapping a button calls onChange with that language.
- Every button has type="button", aria-pressed, and lang set to its language.

How it must look:
- The row: flex flex-wrap gap-2 mb-5
- Every button: min-h-11 rounded-full px-4 font-semibold transition-colors
- The chosen button: bg-ink text-paper
- The other buttons: bg-ink-wash text-ink

Rules: use only these class names for colours. Normal Tailwind colours such as
bg-blue-500 are switched off in our project. Do not use any other library.
```

**Check it:** open http://localhost:5173/n/K7QX2MD5 and tap all three. Then open http://localhost:5173/n/H8TK4WA2. If that notice has only English, there should be no buttons.

**Push it:** follow "How to push" in [the plan](../PLAN.md), with the branch name `p2-language-switch`.

## Step 2. What it said before (push by 11:30 AM)

**File:** `web/src/pages/notice/EarlierVersions.tsx`
**What it does:** when an office changed a notice, students can open the older words.

```text
I am a beginner. Help me write one React component in TypeScript with Tailwind CSS.
Give me the whole file first. Then explain it line by line in simple words.

File: web/src/pages/notice/EarlierVersions.tsx

Keep this start exactly as it is:

import type { Lang, PublicVersion } from '../../../../shared/src/types.ts'
import { Sheet } from '../../ui/Screen.tsx'
import { when } from '../../words.ts'

interface EarlierVersionsProps {
  /** Older versions of the notice, newest first. Empty when it never changed. */
  versions: PublicVersion[]
  lang: Lang
}

export function EarlierVersions({ versions, lang }: EarlierVersionsProps) {

What you need to know:
- PublicVersion is { number: number, text: { en: { title, body }, hi?: { title, body }, te?: { title, body } }, approvedAt: string }
- when(version.approvedAt) gives words such as "today, 3:30 pm".
- <Sheet className="..."> is a white sheet of paper that you can put things in.

What it must do:
- If "versions" is empty, return null.
- Otherwise show a <section> with the heading "What it said before" (h2).
- Under it, one <Sheet> for each version, with a <details> inside.
- The <summary> says: Posted {when(version.approvedAt)}
- Inside are the old title and the old body, in the chosen language. If that
  language is missing, use English. Set lang on the element around the words.

How it must look:
- section: mt-8
- h2: text-[1.35rem] font-bold
- Sheet: mt-3 p-5
- summary: min-h-11 content-center font-semibold
- old title: mt-2 font-bold text-ash
- old body: mt-1 whitespace-pre-line text-ash

Rules: use only these class names for colours. Do not use any other library.
```

**Check it:** open http://localhost:5173/n/K7QX2MD5. The older words said 11 January. Try it in Telugu too.

## After that

Person 1 sends you a prompt for each of these.

1. **"Notices you checked" (1:30 PM).** The front page remembers, on that phone only, which notices a student has checked. When one of them changes, it says so. Many students never look twice, so this matters.
2. **"Ask the office" (4:30 PM).** When nobody has posted a message, the student can send it to the office. The office answers once, and everyone who pastes the same message sees the answer.
3. **Cab form (6:30 PM)**, if we get that far.
4. **Your part of the README and the video:** showing how a student checks a notice.

## Be ready to explain

- What are props? The values a page hands to your component, such as `available` and `value`.
- Who remembers the chosen language? The page (`NoticePage.tsx`). Your buttons only tell it what was tapped.
- Why `aria-pressed` and `lang`? So a blind student's phone says which button is chosen, and reads Telugu as Telugu.
- Why keep the old words? So a student with an old copy can see that it was real once, and what changed.
