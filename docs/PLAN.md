# Our plan

**Submit by Monday night, 28 December.** Round 1 closes on Tuesday, 29 December, 10:00 PM. Tuesday is only a spare day.
The final is on 9 January 2027, 11 AM to 1 PM, at IIT Hyderabad.

## Rules that can get us disqualified

- Name every AI tool in the README, and what it was used for. Add a line to your file in `docs/ai-usage/` with every push.
- Everyone must be able to explain their own code in the final.
- All work must be made after 17 December. Do not copy code from old projects, not even our own.
- Credit every library in the README. Ask Person 1 before adding a new one.
- No real student data. Our college and its people are made up.
- A working live link and a demo video are needed. If one is missing, we are not judged.
- The judges read our commit history. Push small pieces, from your own GitHub account, when you make them.

## How we are scored

There are two score tables, one in the problem statement and one in the rulebook. They mostly agree.

| What | Problem statement | Rulebook | Who leads |
|---|---|---|---|
| The problem, the workflow, new ideas | 20 | 20 | Everyone |
| It works, good backend, clean code | 30 | 40 | Person 1 |
| Messy cases | 20 | 10 | Person 1, then everyone tests |
| Easy to use, looks good on a phone | 15 | 15 | Persons 2 and 3 |
| Presentation and questions (final only) | 15 | 15 | Everyone |

One workflow that works from start to end scores better than many half-built ones. So we finish notices before we start anything else.

Read [the questions judges may ask](QUESTIONS.md) before the video and before the final.

## Order of work

1. **Notices**: write, approve, play, check, change, withdraw. The base works.
2. **Message check**: paste a text, see what was changed. It works.
3. **Three languages**: English, Hindi and Telugu.
4. **Changes reach people**: the front page says when a notice you checked has changed. When nobody posted a message, students can ask the office.
5. **Who was in the room**: only the live microphone counts. No files, no typing, no pasting. The code changes every few seconds, so a recording is too old by the time a friend gets it.
6. **Shared cab**: when a bus is cancelled. We start this only if 1 to 5 work by 4 PM on Monday. If not, it moves to the final.
7. **Airplane-mode quiz**: for the final. Ask the organisers if we may add features after Round 1.

## Who pushes when

Pushes rotate, so it is never the same person. If your piece is not finished, push the part that works.

**Tonight, until 1:30 AM on Sunday 27 December**

| Who | What |
|---|---|
| Person 1 | Push the starting code and invite persons 2 and 3 |
| Persons 2 and 3 | [Set up your laptop](tasks/setup.md). If you finish early, start step 1 on your task sheet |

**Monday 28 December**

| Time | Who | What |
|---|---|---|
| 9:30 AM | Person 1 | The live link in the README |
| 10:00 AM | Person 2 | Language switch |
| 10:30 AM | Person 3 | Hindi and Telugu for the hostel notice, and the sound test results |
| 11:30 AM | Person 2 | What the notice said before |
| 12:00 PM | Person 3 | Notice form in three languages |
| 12:30 PM | Person 1 | High chirp and attendance, and questions to the office, on the server |
| 1:30 PM | Person 2 | "Notices you checked": says when one has changed |
| 2:30 PM | Person 3 | Withdraw and send-back forms |
| 4:00 PM | Person 1 | Attendance on the screen. We decide about the cab |
| 4:30 PM | Person 2 | "Ask the office": a button for messages that nobody can confirm |
| 5:30 PM | Person 3 | QR code on the play page, second round of sound tests |
| 6:30 PM | Person 2 | Cab form, or polish |
| 7:00 PM | Person 1 | Cab split, or fixes |
| 8:00 PM | | No new features. Only fixes, documents and the video |
| 9:00 PM | Everyone | Record the video, 3 to 5 minutes |
| 10:30 PM | Person 1 | Make the repository public and submit |

## How to push

```bash
git switch main
git pull
git switch -c p2-language-switch
```

Do your work, then:

```bash
npm run check
git add .
git commit -m "Add the language switch to the notice page"
git push -u origin p2-language-switch
```

Git prints a link. Open it, press "Create pull request", and tell Person 1. Start the name of your branch with p1, p2 or p3.

Only work in the files on your task sheet. If you are stuck for 20 minutes, ask in the group and send a screenshot.
