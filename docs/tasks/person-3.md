# Person 3: what offices use

You build what the office writes and sees.

First read [the team guide](../TEAM_GUIDE.md). Then [set up your laptop](setup.md).

## Your jobs, in order

| Prompt | Job |
|---|---|
| 2 | Notice form in three languages. It works in English now. You add Hindi and Telugu |
| 5 | Withdraw a notice, send it back to the clerk, or put it back. The server can already do this, but the buttons are missing. The head also has to see the Hindi and Telugu words before approving: today the page shows only English |
| 8 | "Ask the office", the office's side: what students ask, and the buttons to answer |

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

## Prompt 5: withdraw, send back, and check every word

The head of an office approves notices. Before that, they should see every word in all three languages, and what is different from the notice that students see now. They can also send a notice back to the clerk, or withdraw one that is already live. Both need a reason, because someone will ask why.

Get the newest code first, and make a new branch:

```bash
git switch main
git pull
git switch -c p3-decisions
```

**When you have the answer:**

1. Paste the first file into `web/src/pages/office/AskReason.tsx` and the second into `web/src/pages/office/WordsToCheck.tsx`. Replace everything that was there.
2. Open http://localhost:5173/sign-in and tap Kavya R. Find the exam notice under "Live" and press "Change the words". Change 18 to 25 in the English title, but not in the Hindi and Telugu ones. Send it.
3. Sign out and tap Suresh N. In the exam notice, 18 is crossed out and 25 is underlined. Hindi and Telugu say "not changed" in red.
4. Press "Send back", then press the red button without typing. You should see "Say what needs to change." Type a reason and send it.
5. Sign in as Kavya R again. Your reason is there.
6. Sign in as Nandini K and withdraw the hot water notice. Open http://localhost:5173/n/H8TK4WA2. The page is red and shows your reason.
7. Sign in as Leela B, the admin, and press "Put it back".
8. Answer the AI's three questions.
9. Add a line to `docs/ai-usage/person-3.md`.
10. Push it.

## Prompt 8: ask the office, the office's side

Students can send an office a message that nobody has posted. You build what the office sees: the message, how many people asked, and the buttons to answer.

Get the newest code first, and make a new branch:

```bash
git switch main
git pull
git switch -c p3-questions
```

**When you have the answer:**

1. Paste it into `web/src/pages/office/QuestionRow.tsx`. Replace everything that was there.
2. Sign in as Kavya R. Under "Students ask" there is a message about a leaked question paper, and 23 people asked about it.
3. Press "We did not send this". It moves to "Answered lately", with your name. Press "Take it back", and it is open again.
4. Press "Answer with a notice". The form opens with the students' message in it. Go back.
5. Open "Not for your office?" and pass the question on to the Hostel Office. It disappears from your list.
6. Sign out and tap Joseph T. The question is there, with "Passed on by Kavya R, Exam Branch". Another one, about the hostel mess, is marked in red because it has waited for more than a day.
7. Sign in as Leela B, the admin. You see the questions of every office, with the name of the office.
8. Make the window as narrow as a phone. Nothing sticks out at the side.
9. Answer the AI's three questions.
10. Add a line to `docs/ai-usage/person-3.md`.
11. Push it.

## Files to learn

Know these eight well enough to explain them line by line.

| File | What it does |
|---|---|
| `web/src/pages/office/NoticeForm.tsx` | Your form for writing a notice |
| `web/src/pages/WritePage.tsx` | The page around your form. It sends the notice to the server |
| `web/src/pages/office/AskReason.tsx` | Your button that asks for a reason |
| `web/src/pages/office/WordsToCheck.tsx` | Your view of every word, with the changes marked |
| `web/src/pages/office/QuestionRow.tsx` | Your view of one question from students |
| `web/src/pages/OfficePage.tsx` | The office's page, with all of your parts |
| `server/src/people.ts` | Checks passwords and remembers who is signed in |
| `server/src/check-text.ts` | Refuses notices that are empty or too long |

Know in one sentence: `SignInPage.tsx` (signing in), `PlayPage.tsx` and `play.ts` (play a chirp three times), `Field.tsx` (a box to type in), `sample/notices.ts` (our made-up notices).

## Be ready to explain

- Why two people for every notice? One stolen account must not be enough to post a fake one.
- Why is there no "yes, this is true" button for a question? For the same reason. For a yes, the office writes a notice, and a second person approves it.
- Can't someone record the attendance chirp for a friend? Yes, but its code changes every few seconds, so the recording is too old when it arrives. Voice notes also lose the high sound. And one chirp is not enough: a phone has to hear three different ones.
