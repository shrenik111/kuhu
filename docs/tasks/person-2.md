# Person 2: what students see

You build what a student uses after hearing a chirp. Your files already exist and are nearly empty, so you cannot break the rest of the site.

First read [the team guide](../TEAM_GUIDE.md). Then [set up your laptop](setup.md).

## Your jobs, in order

| Prompt | Job |
|---|---|
| 1 | Language buttons |
| 3 | What a notice said before |
| 4 | "Notices you checked": the front page remembers, on that phone only, which notices a student has checked. When one of them changes, it says so |
| 6 | "Ask the office": when nobody has posted a message, the student can send it to the office. The office answers once, and everyone who pastes the same message sees the answer |

Person 1 sends you each prompt when it is your turn. The times are in [the plan](../PLAN.md). At the end, you help with the video: you show how a student checks a notice.

## Prompt 1: language buttons

Copy everything in this box into ChatGPT or Claude.

```text
Help me write one small file for my team's hackathon website. I know Java and C++, but TypeScript and React are new to me.

THE PROJECT
Kuhu is a website where college students check whether a notice is real. An office writes each notice in English, and sometimes in Hindi and Telugu too. We use React 19, TypeScript and Tailwind CSS 4.

MY JOB
Write LanguageSwitch: a row of buttons above the notice. Tapping one shows the notice in that language.

THE FILE TODAY: web/src/pages/notice/LanguageSwitch.tsx

import type { Lang } from '../../../../shared/src/types.ts'

interface LanguageSwitchProps {
  /** The languages this notice was written in. English is always there. */
  available: Lang[]
  value: Lang
  onChange: (lang: Lang) => void
}

/** Lets a student read the notice in English, Hindi or Telugu. */
export function LanguageSwitch(_props: LanguageSwitchProps) {
  return null
}

Lang is the type 'en' | 'hi' | 'te'. The page already uses my component like this:

<LanguageSwitch available={available} value={lang} onChange={setLang} />

The page remembers which language was chosen, so this file needs no useState.

WHAT IT MUST DO
1. If "available" has only one language, return null, because there is nothing to choose.
2. Otherwise, show one button for each language in "available", in that order.
3. The names on the buttons are English for en, हिन्दी for hi and తెలుగు for te. Copy them exactly.
4. Tapping a button calls onChange with its language.
5. For blind students who use a screen reader: put the buttons inside <div role="group" aria-label="Language">. Give every button type="button" and lang set to its language. Set aria-pressed to true on the chosen button and false on the others.

HOW IT MUST LOOK
Use exactly these class names. Other colours are switched off in our project.
- The row: mb-5 flex flex-wrap gap-2
- Every button: min-h-11 rounded-key px-4 font-semibold transition-colors
- The chosen button also has: bg-ink text-paper
- The other buttons also have: bg-ink-wash text-ink hover:bg-ink/15

RULES
- Keep the import, the interface and the name LanguageSwitch as they are.
- Do not import React, and do not add any library.
- Keep the code short, with simple names.

YOUR ANSWER
1. First, give me the whole file in one code block, ready to paste.
2. Then explain it line by line in simple words. Compare every new idea to Java.
3. Then ask me three questions that a hackathon judge could ask about this file. Ask them one at a time, wait for my answer, and tell me what I got wrong.
```

**When you have the answer:**

1. Open `web/src/pages/notice/LanguageSwitch.tsx`, select everything, paste the new code over it and save.
2. Open http://localhost:5173/n/K7QX2MD5. You should see three buttons. Tap each one: the notice changes its language.
3. Open http://localhost:5173/n/H8TK4WA2. This notice has only English, so there should be no buttons.
4. Answer the AI's three questions.
5. Add a line to `docs/ai-usage/person-2.md`.
6. Push it. Follow "How to push" in [the plan](../PLAN.md), with the branch name `p2-language-switch`.

## Files to learn

Know these six well enough to explain them line by line.

| File | What it does |
|---|---|
| `web/src/pages/notice/LanguageSwitch.tsx` | Your language buttons |
| `web/src/pages/notice/EarlierVersions.tsx` | Your list of what the notice said before |
| `web/src/pages/NoticePage.tsx` | The page a student sees after a chirp. It uses both of your files |
| `web/src/pages/notice/Verdict.tsx` | The big coloured answer at the top |
| `web/src/pages/CheckPage.tsx` | Answers "is this message real?" |
| `web/src/pages/check/MarkedText.tsx` | Crosses out wrong words and underlines the right ones |

Know in one sentence: `ListenPage.tsx` (the front page), `hooks.tsx` (loads things from the server), `api.ts` (every question the site asks the server).

## Be ready to explain

- What are props? The values a page hands to your component, such as `available` and `value`.
- Who remembers the chosen language? The page (`NoticePage.tsx`). Your buttons only tell it what was tapped.
- Why `aria-pressed` and `lang`? So a blind student's phone says which button is chosen, and reads Telugu as Telugu.
- Why keep the old words? So a student with an old copy can see that it was real once, and what changed.
