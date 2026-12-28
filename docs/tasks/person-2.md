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

Person 1 sends you the prompt. Paste it into ChatGPT or Claude.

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
