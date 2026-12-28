# Person 3: what offices use

You build what the office writes and sees.

First read [the team guide](../TEAM_GUIDE.md). Then [set up your laptop](setup.md).

## Your jobs, in order

| Prompt | Job |
|---|---|
| 2 | Notice form in three languages. It works in English now. You add Hindi and Telugu |
| 5 | Withdraw a notice, send it back to the clerk, or put it back. The server can already do this, but the buttons are missing. The head also has to see the Hindi and Telugu words before approving: today the page shows only English |

Person 1 sends you each prompt when it is your turn. The times are in [the plan](../PLAN.md). At the end, you help with the video: you show how an office posts a notice.

## Prompt 2: notice form in three languages

Person 1 sends you the prompt. Paste it into ChatGPT or Claude.

**When you have the answer:**

1. Open `web/src/pages/office/NoticeForm.tsx`, select everything, paste the new code over it and save.
2. Open http://localhost:5173/sign-in, tap Kavya R and press "Write a notice".
3. Fill in the English boxes. Press "Add Hindi", type only a title there, and press Send. You should see "Write the notice in Hindi." at the empty box.
4. Clear the Hindi title and press Send again. Now the notice waits for approval.
5. Find the exam notice under "Live" and press "Change the words". Change only the English title. A yellow box should warn you about Hindi and Telugu.
6. Answer the AI's three questions.
7. Add a line to `docs/ai-usage/person-3.md`.
8. Push it. Follow "How to push" in [the plan](../PLAN.md), with the branch name `p3-notice-form`.

## Files to learn

Know these six well enough to explain them line by line.

| File | What it does |
|---|---|
| `web/src/pages/office/NoticeForm.tsx` | Your form for writing a notice |
| `web/src/pages/WritePage.tsx` | The page around your form. It sends the notice to the server |
| `web/src/pages/OfficePage.tsx` | The office's list of notices, with Approve |
| `web/src/pages/SignInPage.tsx` | Signing in |
| `server/src/people.ts` | Checks passwords and remembers who is signed in |
| `server/src/check-text.ts` | Refuses notices that are empty or too long |

Know in one sentence: `PlayPage.tsx` and `play.ts` (play a chirp three times), `Field.tsx` (a box to type in), `sample/notices.ts` (our made-up notices).

## Be ready to explain

- Why two people for every notice? One stolen account must not be enough to post a fake one.
- Can't someone record the attendance chirp for a friend? Yes, but its code changes every few seconds, so the recording is too old when it arrives. Voice notes also lose the high sound. And one chirp is not enough: a phone has to hear three different ones.
