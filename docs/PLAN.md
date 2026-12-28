# Our plan

New here? Read [the team guide](TEAM_GUIDE.md) first.

**Submit by 6 PM on Tuesday, 29 December.** Round 1 closes at 10:00 PM that day, so this leaves four hours for surprises.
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
6. **Shared cab**: when a bus is cancelled. This is for the final, because parts 3 to 5 were not ready by 4 PM on Monday.
7. **Airplane-mode quiz**: for the final. Ask the organisers if we may add features after Round 1.

## Who pushes when

Pushes rotate, so it is never the same person. If your piece is not finished, push the part that works. Person 1 sends the prompts one at a time, in this order.

**Monday 28 December, tonight**

| Aim for | Who | What |
|---|---|---|
| Now | Persons 2, 3 and 4 | Read [the team guide](TEAM_GUIDE.md), then [set up your laptop](tasks/setup.md) |
| 8:30 PM | Person 1 | Put the site online, and the live link in the README |
| 9:30 PM | Person 2 | Prompt 1: language buttons |
| 10:00 PM | Person 4 | Sound tests on two real phones |
| 10:30 PM | Person 3 | Prompt 2: notice form in three languages |
| 11:30 PM | Person 2 | Prompt 3: what the notice said before |
| 12:30 AM | Person 1 | The server part of attendance and of "Ask the office" |

**Tuesday 29 December**

| Aim for | Who | What |
|---|---|---|
| 10:00 AM | Person 4 | Hindi and Telugu checked by people who read them |
| 11:00 AM | Person 2 | Prompt 4: "Notices you checked" |
| 12:00 PM | Person 3 | Prompt 5: withdraw, send back and put back. Also show the head all three languages before approving |
| 1:00 PM | Person 1 | Attendance on the screen |
| 2:00 PM | Person 2 | Prompt 6: "Ask the office" |
| 2:30 PM | Person 4 | Prompt 7: QR code on the play page |
| 3:00 PM | Everyone | No new features. Only fixes, tests and the README |
| 4:00 PM | Everyone, led by Person 4 | Record the video, 3 to 5 minutes |
| 6:00 PM | Person 1 | Make the repository public and submit |
| 10:00 PM | | Round 1 closes |

If we run late, leave out prompts from the end of the list, never the live link or the video.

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

Git prints a link. Open it, press "Create pull request", and tell Person 1. Start the name of your branch with p1, p2, p3 or p4.

Only work in the files on your task sheet. If you are stuck for 20 minutes, ask in the group and send a screenshot.
