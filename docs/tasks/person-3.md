# Person 3: what offices use

You build what the office writes and sees. You also run our sound tests, because everything depends on the sound working between real phones.

First read [the team guide](../TEAM_GUIDE.md). Then [set up your laptop](setup.md).

## Your jobs, in order

| Prompt | Job |
|---|---|
| 2 | Notice form in three languages. It works in English now. You add Hindi and Telugu |
| none | Sound tests on two real phones, see below |
| 5 | Withdraw a notice, send it back to the clerk, or put it back. The server can already do this, but the buttons are missing |
| 7 | QR code on the play page |

Person 1 sends you each prompt when it is your turn. The times are in [the plan](../PLAN.md). At the end, you help with the video: you show how an office posts a notice.

## Sound tests (no AI needed)

Person 1 sends you the live link. Open it on two phones and add `/sound-test` to the end of the address. The page tells you what to do.

Write every result into [SOUND_TEST.md](../SOUND_TEST.md), also the bad ones. **Tell Person 1 at once if the normal chirp gets less than 8 out of 10 in a quiet room.** Then push it, with the branch name `p3-sound-test`.

## Find two readers

AI wrote the Hindi and Telugu in our sample notices, and AI translations can be wrong. Ask someone who reads Hindi and someone who reads Telugu to check the exam notice and the bus notice. Fix what they say in `server/src/sample/notices.ts`.

If you have time left, ask Person 1 for the prompt that adds Hindi and Telugu to the hostel notice.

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

- Why does each sample notice have a fixed id? So a chirp we recorded still works after the data is cleared.
- Why two people for every notice? One stolen account must not be enough to post a fake one.
- Why test with real phones? On a computer the sound is perfect. Real speakers and rooms are not, and we want honest numbers.
- Can't someone record the attendance chirp for a friend? Yes, but its code changes every few seconds, so the recording is too old when it arrives. Voice notes also lose the high sound. And one chirp is not enough: a phone has to hear three different ones.
