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

## Prompt 3: what a notice said before

An office can change a notice, for example when an exam moves. A student with an old copy should see that it was right once, and what is different now.

Get the newest code first, and make a new branch:

```bash
git switch main
git pull
git switch -c p2-earlier-versions
```

**When you have the answer:**

1. Open `web/src/pages/notice/EarlierVersions.tsx`, select everything, paste the new code over it and save.
2. Open http://localhost:5173/n/K7QX2MD5 and scroll down. Under "What it said before", 11 is crossed out and 18 is underlined.
3. Tap हिन्दी and then తెలుగు. The old words change their language too.
4. Open http://localhost:5173/n/H8TK4WA2. This notice never changed, so there should be nothing.
5. Answer the AI's three questions.
6. Add a line to `docs/ai-usage/person-2.md`.
7. Push it.

## Prompt 4: notices you checked

A student checks a notice on Monday. On Wednesday the office changes it. How should the student find out? Their phone remembers which notices it has checked, and the front page says when one is different now.

Get the newest code first, and make a new branch:

```bash
git switch main
git pull
git switch -c p2-checked-notices
```

**When you have the answer:**

1. Paste the first file into `web/src/remember.ts` and the second into `web/src/pages/listen/CheckedNotices.tsx`. Replace everything that was there.
2. Open http://localhost:5173/n/K7QX2MD5 and tap తెలుగు. Then open http://localhost:5173 and scroll down. The exam notice is under "Notices you checked".
3. Open the exam notice again. It is in Telugu at once, because the phone remembers the language too.
4. Sign in as Kavya R, change 18 to 20 in the exam notice and send it. Sign out, sign in as Suresh N and approve it.
5. Open the front page. A violet strip at the top says that the notice has changed. Tap it, then go back. The strip is gone.
6. Answer the AI's three questions.
7. Add a line to `docs/ai-usage/person-2.md`.
8. Push it.

## Prompt 6: ask the office, the student's side

When no office has posted a message, the student can ask one. The same message from many students is one question, so the office answers once and everybody sees it.

Get the newest code first, and make a new branch:

```bash
git switch main
git pull
git switch -c p2-ask-the-office
```

**When you have the answer:**

1. Paste the first file into `web/src/pages/check/AskOffice.tsx` and the second into `web/src/pages/listen/OwnQuestions.tsx`. Replace everything that was there.
2. On the front page, paste "Tomorrow is a holiday for the whole college because of heavy rain. No classes and no labs." and check it. Under the black part you see three offices. Tap Exam Branch. Now 1 person has asked.
3. Open http://localhost:5173 in a private window and check the same message. You can ask too, and then it says that 2 people asked.
4. In the private window, sign in as Kavya R and press "We did not send this" under your message. Now look at the first window: it turns red by itself within 5 seconds.
5. Open the front page. Under "You asked about" you see your message and the answer.
6. Check this message: "The hostel mess stays closed this Sunday. Everybody has to arrange their own food." It has waited for more than a day, so the page tells you to ask in person.
7. Answer the AI's three questions.
8. Add a line to `docs/ai-usage/person-2.md`.
9. Push it.

## Files to learn

Know these eight well enough to explain them line by line.

| File | What it does |
|---|---|
| `web/src/pages/notice/LanguageSwitch.tsx` | Your language buttons |
| `web/src/pages/notice/EarlierVersions.tsx` | Your list of what the notice said before |
| `web/src/remember.ts` | What a phone remembers: checked notices and the language. The quiz saves its answers with the same `read` and `write` |
| `web/src/pages/listen/CheckedNotices.tsx` | Your list of notices that were checked on this phone |
| `web/src/pages/check/AskOffice.tsx` | Your part for asking an office |
| `web/src/pages/NoticePage.tsx` | The page a student sees after a chirp. It uses your first two files |
| `web/src/pages/CheckPage.tsx` | Answers "is this message real?" |
| `web/src/pages/check/MarkedText.tsx` | Crosses out wrong words and underlines the right ones |

Know in one sentence: `ListenPage.tsx` (the front page), `Verdict.tsx` (the big coloured answer at the top), `OwnQuestions.tsx` (what this phone asked about), `hooks.tsx` (loads things from the server), `api.ts` (every question the site asks the server).

## Be ready to explain

- What are props? The values a page hands to your component, such as `available` and `value`.
- Who remembers the chosen language? The page (`NoticePage.tsx`). Your buttons only tell it what was tapped.
- Why `aria-pressed` and `lang`? So a blind student's phone says which button is chosen, and reads Telugu as Telugu.
- Why keep the old words? So a student with an old copy can see that it was real once, and what changed.
- Who knows which notices a student has checked? Only their phone, in the browser's own storage. Our server keeps no list.
- Why does the page turn red by itself? It asks our server every 5 seconds if the office has answered. That code is in `CheckPage.tsx`.
